import { MeasurementLineChart } from '@/components/MeasurementLineChart/MeasurementLineChart';
import { Text } from '@/components/Typography/Typography';
import type { ThemeColors } from '@/theme/colors';
import { measurementFields, type BodyWeightEntry, type MeasurementKey } from '@/types/bodyWeight';
import { formatWorkoutDate } from '@/utils/date';
import { displayNumber } from '@/utils/stats';
import { View } from 'react-native';

export function BodyWeightChart({ entries, colors, field }: { entries: BodyWeightEntry[]; colors: ThemeColors; field: MeasurementKey }) {
    const unit = measurementFields.find(item => item.key === field)!.unit;
    const measured = entries.filter(entry => entry[field] !== null);
    const latest = measured[0], previous = measured[1];
    if (!latest) return <Text style={{ color: colors.textSecondary }}>Пока нет замеров</Text>;
    const samples = measured.slice(0, 12).reverse();
    const diff = previous ? latest[field]! - previous[field]! : 0;
    return <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 26, fontWeight: '700', color: colors.textPrimary }}>{displayNumber(latest[field]!)} {unit}</Text>
        <Text style={{ color: colors.textSecondary }}>Последний замер {formatWorkoutDate(latest.date)}</Text>
        {previous ? <Text style={{ color: diff > 0 ? colors.success : diff < 0 ? colors.danger : colors.textSecondary }}>{diff > 0 ? '+' : ''}{displayNumber(diff)} {unit} с предыдущего замера</Text>
            : <Text style={{ color: colors.textSecondary }}>График появится после второго замера</Text>}
        <MeasurementLineChart samples={samples.map(entry => ({ id: entry.id, date: entry.date, value: entry[field]! }))} unit={unit} colors={colors} />
    </View>;
}
