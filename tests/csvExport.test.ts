import { describe, expect, it } from 'vitest';
import { Ester, Route } from '../src/domain';
import { exportToCSV } from '../src/services/export';
import { formatDate, formatTime } from '../src/utils/helpers';

const labels: Record<string, string> = {
    'export.col.type': 'Type',
    'export.col.date': 'Date',
    'export.col.time': 'Time',
    'export.col.item': 'Item',
    'export.col.value': 'Value',
    'export.col.unit': 'Unit',
    'export.col.route_ester': 'Route/ester',
    'export.val.dose': 'Dose',
    'export.val.lab': 'Lab',
};

const t = (key: string) => labels[key] ?? key;

describe('exportToCSV', () => {
    it('includes a Time column for both dose events and lab results', () => {
        const doseTs = new Date('2026-12-20T06:06:00Z');
        const labTs = new Date('2026-12-19T03:14:00Z');

        const csv = exportToCSV({
            events: [
                {
                    id: 'd1',
                    route: Route.injection,
                    ester: Ester.EN,
                    doseMG: 10,
                    timeH: doseTs.getTime() / 3600000,
                    extras: {},
                },
            ],
            labResults: [
                {
                    id: 'l1',
                    timeH: labTs.getTime() / 3600000,
                    concValue: 141,
                    unit: 'pg/ml',
                },
            ],
            weight: 70,
            lang: 'en',
            t,
            timeZone: 'UTC',
        });

        const lines = csv.split('\n');
        expect(lines).toEqual([
            'Type,Date,Time,Item,Value,Unit,Route/ester',
            `Dose,${formatDate(doseTs, 'en', 'UTC')},${formatTime(doseTs, 'UTC')},Estradiol,10,mg,injection - EEn`,
            `Lab,${formatDate(labTs, 'en', 'UTC')},${formatTime(labTs, 'UTC')},Estradiol,141,pg/ml,-`,
        ]);
    });
});
