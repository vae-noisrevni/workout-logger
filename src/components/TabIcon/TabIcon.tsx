import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

export function TabIcon({ name, focused, color, accent }: {
    name: keyof typeof Ionicons.glyphMap;
    focused: boolean;
    color: string;
    accent: string;
}) {
    const progress = useSharedValue(focused ? 1 : 0);
    useEffect(() => {
        progress.set(focused
            ? withSpring(1, { damping: 14, stiffness: 180, mass: 0.7, reduceMotion: ReduceMotion.System })
            : withTiming(0, { duration: 160, reduceMotion: ReduceMotion.System }));
    }, [focused, progress]);

    const iconStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: -2 * progress.value }, { scale: 1 + 0.08 * progress.value }],
    }));
    const haloStyle = useAnimatedStyle(() => ({
        opacity: 0.13 * progress.value,
        transform: [{ scale: 0.7 + 0.3 * progress.value }],
    }));
    const indicatorStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [{ scaleX: 0.4 + 0.6 * progress.value }],
    }));

    return <Animated.View style={styles.container}>
        <Animated.View pointerEvents="none" style={[styles.halo, { backgroundColor: accent }, haloStyle]} />
        <Animated.View style={iconStyle}><Ionicons name={name} size={26} color={color} /></Animated.View>
        <Animated.View pointerEvents="none" style={[styles.indicator, { backgroundColor: accent }, indicatorStyle]} />
    </Animated.View>;
}

const styles = StyleSheet.create({
    container: { width: 48, height: 32, alignItems: 'center', justifyContent: 'center' },
    halo: { position: 'absolute', width: 42, height: 30, borderRadius: 15 },
    indicator: { position: 'absolute', bottom: 0, width: 13, height: 2, borderRadius: 1 },
});
