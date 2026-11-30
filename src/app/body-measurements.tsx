import { Text } from '@/components/Typography/Typography';
import { useBodyWeight } from '@/hooks/useBodyWeight';
import { useTheme } from '@/theme/ThemeContext';
import { measurementFields, type MeasurementKey } from '@/types/bodyWeight';
import { formatWorkoutDate } from '@/utils/date';
import { displayNumber } from '@/utils/stats';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Zone = { key: MeasurementKey; side?: string; x: number; y: number; width: number; height: number };
// Координаты соответствуют исходному PNG 724 × 2172.
const zones: Zone[] = [
    { key: 'chest_cm', x: 190, y: 450, width: 344, height: 185 },
    { key: 'waist_cm', x: 220, y: 750, width: 284, height: 110 },
    { key: 'hips_cm', x: 200, y: 900, width: 324, height: 110 },
    { key: 'biceps_cm', side: 'слева', x: 100, y: 560, width: 105, height: 210 },
    { key: 'biceps_cm', side: 'справа', x: 519, y: 560, width: 105, height: 210 },
    { key: 'thigh_cm', side: 'слева', x: 175, y: 1030, width: 155, height: 290 },
    { key: 'thigh_cm', side: 'справа', x: 394, y: 1030, width: 155, height: 290 },
    { key: 'calf_cm', side: 'слева', x: 175, y: 1460, width: 135, height: 270 },
    { key: 'calf_cm', side: 'справа', x: 414, y: 1460, width: 135, height: 270 },
];
const overlays: Partial<Record<MeasurementKey, number>> = {
    chest_cm: require('../../assets/images/body/approved-chest.svg'),
    waist_cm: require('../../assets/images/body/approved-waist.svg'),
    hips_cm: require('../../assets/images/body/approved-hips.svg'),
    biceps_cm: require('../../assets/images/body/approved-biceps.svg'),
    thigh_cm: require('../../assets/images/body/approved-thighs.svg'),
    calf_cm: require('../../assets/images/body/approved-calves.svg'),
};

export default function BodyMeasurementsScreen() {
    const colors = useTheme(), { entries, error } = useBodyWeight();
    const [selected, setSelected] = useState<Zone | null>(null);
    const [stage, setStage] = useState({ width: 0, height: 0 });
    const [zoom] = useState(() => new Animated.Value(0));
    useEffect(() => { Animated.timing(zoom, { toValue: selected ? 1 : 0, duration: 250, useNativeDriver: true }).start(); }, [selected, zoom]);
    const width = Math.min(stage.width * 0.94, stage.height / 3);
    const height = width * 3;
    const field = measurementFields.find(item => item.key === selected?.key);
    const measured = selected ? entries.filter(entry => entry[selected.key] !== null) : [];
    const latest = measured[0], previous = measured[1];
    const diff = latest && previous && selected ? latest[selected.key]! - previous[selected.key]! : null;
    const weight = entries.find(entry => entry.weight_kg !== null);
    const shiftY = selected ? (1086 - selected.y - selected.height / 2) * height / 2172 * 0.55 : 0;
    return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
            <View style={{ flex: 1 }}><Text style={[styles.title, { color: colors.textPrimary }]}>Замеры тела</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>Нажмите на отмеченную область</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Закрыть" onPress={() => router.back()} style={[styles.close, { backgroundColor: colors.surfaceElevated }]}><Ionicons name="close" size={23} color={colors.textPrimary} /></Pressable>
        </View>
        {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger, marginHorizontal: 20 }}>{error}</Text>}
        <View style={styles.stage} onLayout={event => setStage(event.nativeEvent.layout)}>
            {!selected && <View style={[styles.weight, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}><Text style={{ color: colors.textSecondary, fontSize: 11 }}>ВЕС ТЕЛА</Text><Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 17 }}>{weight ? `${displayNumber(weight.weight_kg!)} кг` : '—'}</Text></View>}
            {width > 0 && <Animated.View style={{ width, height, transform: [{ translateY: zoom.interpolate({ inputRange: [0, 1], outputRange: [0, shiftY] }) }, { scale: zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }] }}>
                <Image source={require('../../assets/images/body/mannequin-approved.png')} style={StyleSheet.absoluteFill} contentFit="fill" accessibilityIgnoresInvertColors />
                {selected && <Image source={overlays[selected.key]} style={StyleSheet.absoluteFill} contentFit="fill" accessibilityElementsHidden importantForAccessibility="no" pointerEvents="none" />}
                {zones.map(zone => {
                    const item = measurementFields.find(value => value.key === zone.key)!;
                    const entry = entries.find(value => value[zone.key] !== null);
                    const active = selected?.key === zone.key;
                    return <Pressable key={`${zone.key}-${zone.side ?? 'center'}`} accessibilityRole="button"
                        accessibilityLabel={`${item.label}${zone.side ? ` ${zone.side}` : ''}, ${entry ? `${displayNumber(entry[zone.key]!)} ${item.unit}` : 'нет замеров'}`}
                        accessibilityState={{ selected: active }} hitSlop={6} onPress={() => setSelected(zone)}
                        style={{ position: 'absolute', left: `${zone.x / 7.24}%`, top: `${zone.y / 21.72}%`, width: `${zone.width / 7.24}%`, height: `${zone.height / 21.72}%`, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={[styles.marker, { borderColor: active ? '#fff' : colors.accent, backgroundColor: active ? colors.accent : colors.surfaceElevated }]}>
                            <View style={[styles.markerDot, { backgroundColor: active ? '#fff' : colors.accent }]} />
                        </View>
                    </Pressable>;
                })}
            </Animated.View>}
            {!selected && measurementFields.slice(1).map((item, index) => {
                const entry = entries.find(value => value[item.key] !== null);
                const positions = [{ top: '25%', right: 12 }, { top: '37%', right: 12 }, { top: '44%', right: 12 }, { top: '30%', left: 12 }, { top: '54%', left: 12 }, { top: '73%', left: 12 }] as const;
                return <View key={item.key} pointerEvents="none" style={[styles.label, positions[index], { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontSize: 11 }}>{item.label}</Text>
                    <Text numberOfLines={1} style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 14 }}>{entry ? `${displayNumber(entry[item.key]!)} ${item.unit}` : '—'}</Text>
                </View>;
            })}
            {field && selected && <View style={[styles.detail, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <View style={styles.detailHeader}><Text style={[styles.title, { color: colors.textPrimary }]}>{field.label}</Text><Pressable accessibilityRole="button" accessibilityLabel="Показать тело целиком" onPress={() => setSelected(null)} style={styles.close}><Ionicons name="contract-outline" size={22} color={colors.textPrimary} /></Pressable></View>
                {latest ? <><Text style={{ color: colors.textPrimary, fontSize: 27, fontWeight: '700' }}>{displayNumber(latest[selected.key]!)} {field.unit}</Text><Text style={{ color: colors.textSecondary }}>{formatWorkoutDate(latest.date)}</Text>{diff !== null && <Text style={{ color: diff > 0 ? colors.success : diff < 0 ? colors.danger : colors.textSecondary }}>{diff > 0 ? '+' : ''}{displayNumber(diff)} {field.unit} с предыдущего замера</Text>}</> : <Text style={{ color: colors.textSecondary }}>Пока нет замеров</Text>}
            </View>}
        </View>
    </SafeAreaView>;
}
const styles = StyleSheet.create({
    screen: { flex: 1 }, header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 20, fontWeight: '700' }, close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    stage: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    marker: { width: 27, height: 27, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', opacity: 0.94 }, markerDot: { width: 7, height: 7, borderRadius: 4 },
    weight: { position: 'absolute', top: 8, left: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: 1 },
    label: { position: 'absolute', minWidth: 76, maxWidth: 100, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
    detail: { position: 'absolute', left: 16, right: 16, bottom: 12, borderRadius: 18, borderWidth: 1, padding: 16, gap: 4 }, detailHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
