import { exerciseGradient } from '@/theme/exerciseGradient';
import { Text } from '@/components/Typography/Typography';
import type { Exercise } from '@/types/exercise';
import type { PresetExercise } from '@/types/presets';
import { useTheme } from '@/theme/ThemeContext';
import { StyleSheet, View } from 'react-native';

export function PresetExerciseList({ plan, exercisesById, showSets = false, inline = false }: {
    plan: PresetExercise[];
    exercisesById: ReadonlyMap<number, Exercise>;
    showSets?: boolean;
    inline?: boolean;
}) {
    const colors = useTheme();
    if (!plan.length) return <Text style={{ color: colors.textSecondary }}>Нет упражнений</Text>;

    if (inline) return <View style={styles.inlineList}>
        {plan.map(({ exercise_id }) => {
            const exercise = exercisesById.get(exercise_id);
            return <View key={exercise_id} style={styles.inlineItem}>
                <View style={[styles.dot, exerciseGradient(exercise?.color ?? colors.border)]} />
                <Text style={{ color: colors.textPrimary, flexShrink: 1 }}>{exercise?.name ?? 'Упражнение недоступно'}</Text>
            </View>;
        })}
    </View>;

    return <View style={styles.list}>
        {plan.map(({ exercise_id, sets }) => {
            const exercise = exercisesById.get(exercise_id);
            return <View key={exercise_id} style={styles.row}>
                <View style={[styles.dot, exerciseGradient(exercise?.color ?? colors.border)]} />
                <Text style={{ flex: 1, color: colors.textPrimary }}>{exercise?.name ?? 'Упражнение недоступно'}</Text>
                {showSets && <Text style={{ color: colors.textSecondary }}>{sets.length} подх.</Text>}
            </View>;
        })}
    </View>;
}

const styles = StyleSheet.create({
    list: { gap: 8 },
    inlineList: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
    inlineItem: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4 },
});
