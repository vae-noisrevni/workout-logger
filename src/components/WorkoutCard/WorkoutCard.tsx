import { exerciseGradient } from '@/theme/exerciseGradient';
import { Text } from '@/components/Typography/Typography';
import type { ReactNode } from 'react';
import { WeightValue } from '@/components/WeightValue/WeightValue';
// src/components/WorkoutCard/WorkoutCard.tsx
import { EXERCISE_TYPE_LABELS } from '@/types/exercise';
import type { ThemeColors } from '@/theme/colors';
import { ResolvedDraftExercise } from '@/utils/resolveDraft';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

interface Props {
    exercise: ResolvedDraftExercise;
    colors: ThemeColors;
    onPress: () => void;
    onRemove: () => void;
    dragHandle: ReactNode;
}

export function WorkoutCard({ exercise, colors, onPress, onRemove, dragHandle }: Props) {
    return (
        <Pressable
            onPress={onPress}
            style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
        >
            <View
                style={[styles.colorBar, exerciseGradient(exercise.color)]}
            />

            <View style={styles.body}>
                <View style={styles.header}>
                    {dragHandle}
                    <Text
                        numberOfLines={1}
                        style={[styles.name, { color: colors.textPrimary }]}
                    >
                        {exercise.name}
                    </Text>
                    <Pressable
                        accessibilityLabel="Убрать упражнение"
                        onPress={onRemove}
                        hitSlop={6}
                        style={styles.removeButton}
                    >
                        <Ionicons
                            name="close-circle"
                            size={22}
                            color={colors.textSecondary}
                        />
                    </Pressable>
                </View>

                <Text style={[styles.type, { color: colors.textSecondary }]}>{EXERCISE_TYPE_LABELS[exercise.type]}</Text>
                {!exercise.sets.length && <Text style={{ color: colors.textSecondary }}>Добавьте первый подход</Text>}
                <View style={styles.setsList}>
                    {exercise.sets.map((set, index) => (
                        <View key={set.id} style={styles.setRow}>
                            <Text
                                style={[
                                    styles.setIndex,
                                    { color: colors.textSecondary },
                                ]}
                            >
                                {index + 1}
                            </Text>
                            <Text
                                style={[
                                    styles.setValue,
                                    { color: colors.textPrimary },
                                ]}
                            >
                                {set.reps}
                                <Text style={{ color: colors.textSecondary }}>
                                    {' '}
                                    повт.
                                </Text>
                            </Text>
                            {true && (
                                <Text
                                    style={[
                                        styles.setWeight,
                                        { color: colors.textPrimary },
                                    ]}
                                >
                                    <WeightValue value={set.weight}/>
                                </Text>
                            )}
                        </View>
                    ))}
                </View>

                {exercise.comment?.trim() ? (
                    <View style={[styles.commentRow, { backgroundColor: colors.surfaceElevated }]}>
                        <Ionicons
                            name="chatbubble-outline"
                            size={14}
                            color={colors.textSecondary}
                        />
                        <Text
                            numberOfLines={2}
                            style={[
                                styles.comment,
                                { color: colors.textSecondary },
                            ]}
                        >
                            {exercise.comment.trim()}
                        </Text>
                    </View>
                ) : null}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        borderRadius: 14,
        marginBottom: 10,
        overflow: 'hidden',
    },
    colorBar: {
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
    },
    body: {
        flex: 1,
        padding: 14,
        gap: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    name: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
    },
    removeButton: {
        padding: 2,
    },
    type: { fontSize: 12, marginTop: -8 },
    setsList: { gap: 6 },
    commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 10 },
    comment: { flex: 1, fontSize: 13, lineHeight: 18 },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    setIndex: {
        width: 18,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    setValue: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
    },
    setWeight: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
    },
});
