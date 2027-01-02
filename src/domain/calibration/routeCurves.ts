import { Ester, Route } from '../types';
import type { DoseEvent, PKParams } from '../types';
import { CorePK, isEstradiolEster, isPlausibleBirthYear } from '../constants';
import { resolveParams } from '../dispatch';
import { PrecomputedEventModel, computeMaxLifetimeH } from '../shared/eventModel';
import { getActivePKParams, setActivePKParams } from '../shared/activeParams';

// The estradiol model is linear in dose: the curve is a sum of one term per
// dose, and each dose's term is its route/ester's absorption kernel times that
// route/ester's bioavailability. Splitting the sum by (route, ester) therefore
// lets a personal factor per group scale its own part exactly, with no new
// simulation. This file evaluates those per-route or per-group parts at chosen
// times, for a personal clearance multiplier and a personal absorption multiplier.
//
// It mirrors runSimulation's estradiol branch (same event filter, same
// per-event models, same volume) and computes nothing else, so evaluating it
// on the baseline's own time grid costs a fraction of a full simulation.

/** E2 by route at each requested time, pg/mL. `conc[r][i]` belongs to `routes[r]` at `times[i]`. */
export interface RouteCurves {
    routes: Route[];
    conc: Float64Array[];
}

/** Composite key for hierarchical (route, ester) calibration groups: `${route}:${ester}`. */
export type E2GroupKey = `${Route}:${Ester}`;

/** E2 by (route, ester) group at each requested time, pg/mL. */
export interface GroupCurves {
    groups: E2GroupKey[];
    conc: Float64Array[];
}

export function e2GroupKey(route: Route, ester: Ester): E2GroupKey {
    return `${route}:${ester}`;
}

export function parseE2GroupKey(key: string): { route: Route; ester: Ester } | null {
    const sep = key.indexOf(':');
    if (sep <= 0 || sep === key.length - 1) return null;
    return { route: key.slice(0, sep) as Route, ester: key.slice(sep + 1) as Ester };
}

/** The routes that carry estradiol in these events, in a fixed order. */
export function e2Routes(events: DoseEvent[]): Route[] {
    const seen = new Set<Route>();
    for (const e of events) if (isE2Event(e)) seen.add(e.route);
    return Object.values(Route).filter(r => seen.has(r));
}

const ROUTE_ORDER = Object.values(Route);
const ESTER_ORDER = Object.values(Ester);

/** The (route, ester) pairs that carry estradiol in these events, in a fixed order. */
export function e2Groups(events: DoseEvent[]): E2GroupKey[] {
    const seen = new Set<E2GroupKey>();
    for (const e of events) if (isE2Event(e)) seen.add(e2GroupKey(e.route, e.ester));
    return [...seen].sort((a, b) => {
        const pa = parseE2GroupKey(a)!;
        const pb = parseE2GroupKey(b)!;
        const rDiff = ROUTE_ORDER.indexOf(pa.route) - ROUTE_ORDER.indexOf(pb.route);
        if (rDiff !== 0) return rDiff;
        const ea = ESTER_ORDER.indexOf(pa.ester);
        const eb = ESTER_ORDER.indexOf(pb.ester);
        if (ea !== eb && ea >= 0 && eb >= 0) return ea - eb;
        return a.localeCompare(b);
    });
}

function isE2Event(e: DoseEvent): boolean {
    return e.route !== Route.patchRemove && isEstradiolEster(e.ester);
}

/**
 * Per-route E2 at `times` (ascending) with clearance × `kMul` and absorption
 * (every first-order uptake rate: depot release, gut, mucosa, skin) × `absMul`.
 * Zero-order patch delivery has no uptake rate and is left as it is.
 */
export function e2RouteCurves(
    events: DoseEvent[],
    bodyWeightKG: number,
    birthYear: number | null,
    times: ArrayLike<number>,
    kMul: number,
    absMul: number,
    routes: Route[] = e2Routes(events),
): RouteCurves {
    const conc = evaluateGroupedCurves(events, bodyWeightKG, birthYear, times, kMul, absMul, routes, e => e.route);
    return { routes, conc };
}

/**
 * Per-(route, ester) E2 at `times` (ascending) with clearance × `kMul` and
 * absorption × `absMul`. Used by MCMC personal PK so switching esters (e.g.
 * EV → EEn) does not force both esters to share one injection multiplier.
 */
export function e2GroupCurves(
    events: DoseEvent[],
    bodyWeightKG: number,
    birthYear: number | null,
    times: ArrayLike<number>,
    kMul: number,
    absMul: number,
    groups: E2GroupKey[] = e2Groups(events),
): GroupCurves {
    const conc = evaluateGroupedCurves(events, bodyWeightKG, birthYear, times, kMul, absMul, groups, e =>
        e2GroupKey(e.route, e.ester),
    );
    return { groups, conc };
}

function evaluateGroupedCurves<K extends string>(
    events: DoseEvent[],
    bodyWeightKG: number,
    birthYear: number | null,
    times: ArrayLike<number>,
    kMul: number,
    absMul: number,
    keys: K[],
    keyOf: (e: DoseEvent) => K,
): Float64Array[] {
    const conc = keys.map(() => new Float64Array(times.length));
    if (!keys.length || bodyWeightKG <= 0) return conc;
    const born = isPlausibleBirthYear(birthYear) ? birthYear : null;
    const saved = getActivePKParams();
    setActivePKParams({ ...saved, e2_kClear: saved.e2_kClear * kMul, e2_kClearInj: saved.e2_kClearInj * kMul });
    try {
        // Patch removals stay in the list each model sees: they pair with applications.
        const kept = events.filter(e => isEstradiolEster(e.ester));
        const sorted = [...kept].sort((a, b) => a.timeH - b.timeH);
        const keyIndex = new Map(keys.map((k, i) => [k, i]));
        const models = sorted
            .filter(isE2Event)
            .map(e => {
                const base = resolveParams(e, born, bodyWeightKG);
                const params: PKParams =
                    absMul === 1 ? base : { ...base, k1_fast: base.k1_fast * absMul, k1_slow: base.k1_slow * absMul };
                return {
                    model: new PrecomputedEventModel(e, sorted, params),
                    start: e.timeH,
                    life: computeMaxLifetimeH(params, e, sorted),
                    r: keyIndex.get(keyOf(e)) ?? -1,
                };
            })
            .filter(m => m.r >= 0);

        const scale = 1e9 / (CorePK.vdPerKG * bodyWeightKG * 1000);
        const active: typeof models = [];
        let next = 0;
        for (let i = 0; i < times.length; i++) {
            const t = times[i];
            while (next < models.length && models[next].start <= t) active.push(models[next++]);
            for (let j = 0; j < active.length;) {
                if (t - active[j].start > active[j].life) {
                    active[j] = active[active.length - 1];
                    active.pop();
                } else j++;
            }
            for (const m of active) conc[m.r][i] += m.model.amount(t) * scale;
        }
    } finally {
        setActivePKParams(saved);
    }
    return conc;
}
