import { DoseEvent, Ester, LabResult, activeCompoundName, isT_LabUnit } from '../domain';
import { formatDate, formatTime } from '../utils/helpers';
import { Lang } from '../i18n/translations';

const ESTER_DISPLAY_CODE: Partial<Record<Ester, string>> = {
    [Ester.EN]: 'EEn',
    [Ester.EU]: 'EUn',
};

export const displayEsterCode = (ester: string): string => ESTER_DISPLAY_CODE[ester as Ester] ?? ester;

// Define the type for user-friendly export data
interface ExportData {
    events: DoseEvent[];
    labResults: LabResult[];
    weight: number;
    lang: Lang;
    t: (key: string) => string;
    timeZone?: string;
}

export const exportToCSV = (data: ExportData): string => {
    const { events, labResults, lang, t, timeZone } = data;
    const rows = [];

    // Header
    rows.push([
        t('export.col.type'),
        t('export.col.date'),
        t('export.col.time'),
        t('export.col.item'),
        t('export.col.value'),
        t('export.col.unit'),
        t('export.col.route_ester'),
    ]);

    // Events
    events.forEach(e => {
        const ts = new Date(e.timeH * 3600000);
        rows.push([
            t('export.val.dose'),
            formatDate(ts, lang, timeZone),
            formatTime(ts, timeZone),
            activeCompoundName(e.ester),
            e.doseMG,
            'mg',
            `${e.route} - ${displayEsterCode(e.ester)}`,
        ]);
    });

    // Labs
    labResults.forEach(l => {
        const ts = new Date(l.timeH * 3600000);
        rows.push([
            t('export.val.lab'),
            formatDate(ts, lang, timeZone),
            formatTime(ts, timeZone),
            isT_LabUnit(l.unit) ? 'Testosterone' : 'Estradiol',
            l.concValue,
            l.unit,
            '-',
        ]);
    });

    return rows.map(r => r.join(',')).join('\n');
};
