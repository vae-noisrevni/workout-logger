import { BodyModel } from '@/components/BodyModel/BodyModel';
import { Text } from '@/components/Typography/Typography';
import { useBodyWeight } from '@/hooks/useBodyWeight';
import { useTheme } from '@/theme/ThemeContext';
import { headingFont } from '@/theme/typography';
import { measurementFields, type MeasurementKey } from '@/types/bodyWeight';
import { formatWorkoutDate } from '@/utils/date';
import { displayNumber } from '@/utils/stats';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function BodyMeasurementsScreen() {
    const colors = useTheme(), { entries, error } = useBodyWeight();
    const [selected, setSelected] = useState<MeasurementKey | null>(null);
    const field = measurementFields.find(item => item.key === selected);
    const measured = selected ? entries.filter(entry => entry[selected] !== null) : [];
    const latest = measured[0], previous = measured[1];
    const diff = latest && previous && selected ? latest[selected]! - previous[selected]! : null;
    const weight = entries.find(entry => entry.weight_kg !== null);
    return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Назад" onPress={() => router.back()} style={styles.close}><Ionicons name="arrow-back" size={24} color={colors.textPrimary} /></Pressable>
            <View style={{ flex: 1 }}><Text style={[styles.screenTitle, { color: colors.textPrimary }]}>Замеры тела</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>Поверните модель или выберите область</Text></View>
        </View>
        {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger, marginHorizontal: 20 }}>{error}</Text>}
        <View style={styles.stage}>
            <View style={[styles.weight, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={{ color: colors.textSecondary, fontSize: 11 }}>ВЕС ТЕЛА</Text><Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{weight ? `${displayNumber(weight.weight_kg!)} кг` : '—'}</Text></View>
            <BodyModel selected={selected} onSelect={setSelected} textColor={colors.textSecondary} />
            {measurementFields.slice(1).map((item, index) => {
                const value = entries.find(entry => entry[item.key] !== null)?.[item.key];
                const positions = [{ top: '24%', right: 8 }, { top: '36%', right: 8 }, { top: '45%', right: 8 }, { top: '29%', left: 8 }, { top: '55%', left: 8 }, { top: '73%', left: 8 }] as const;
                return <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: selected === item.key }} onPress={() => setSelected(item.key)}
                    style={[styles.label, positions[index], { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{item.label}</Text>
                    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{value == null ? '—' : `${displayNumber(value)} ${item.unit}`}</Text>
                </Pressable>;
            })}
            {field && selected && <View style={[styles.detail, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.detailHeader}><Text style={[styles.title, { color: colors.textPrimary }]}>{field.label}</Text><Pressable accessibilityRole="button" accessibilityLabel="Снять выделение" onPress={() => setSelected(null)} style={styles.close}><Ionicons name="close" size={22} color={colors.textPrimary} /></Pressable></View>
                {latest ? <><Text style={{ color: colors.textPrimary, fontSize: 27, fontWeight: '700' }}>{displayNumber(latest[selected]!)} {field.unit}</Text><Text style={{ color: colors.textSecondary }}>{formatWorkoutDate(latest.date)}</Text>{diff !== null && <Text style={{ color: diff > 0 ? colors.success : diff < 0 ? colors.danger : colors.textSecondary }}>{diff > 0 ? '+' : ''}{displayNumber(diff)} {field.unit} с предыдущего замера</Text>}</> : <Text style={{ color: colors.textSecondary }}>Пока нет замеров</Text>}
            </View>}
        </View>
    </SafeAreaView>;
}
const styles = StyleSheet.create({
    screen: { flex: 1 }, header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
    screenTitle: { fontFamily: headingFont, fontSize: 20 },
    title: { fontSize: 20, fontWeight: '700' }, close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    stage: { flex: 1, paddingBottom: 12, gap: 8 },
    weight: { position: 'absolute', zIndex: 1, top: 8, left: 8, borderRadius: 10, borderWidth: 1, padding: 8 },
    label: { position: 'absolute', zIndex: 1, minWidth: 76, minHeight: 44, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
    detail: { position: 'absolute', zIndex: 2, left: 16, right: 16, bottom: 12, borderRadius: 12, borderWidth: 1.5, padding: 12, gap: 4 },
    detailHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
