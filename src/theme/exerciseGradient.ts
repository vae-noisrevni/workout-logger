import type { ViewStyle } from 'react-native';

// Сохраняем исходный цвет как запасной вариант для платформ без градиентов.
export function exerciseGradient(color: string): ViewStyle {
    const match = /^#([\da-f]{6})$/i.exec(color);
    if (!match) return { backgroundColor: color };
    const value = parseInt(match[1], 16);
    const channels = [value >> 16, (value >> 8) & 255, value & 255];
    const shade = (amount: number) => `#${channels.map((channel) =>
        Math.round(amount > 0 ? channel + (255 - channel) * amount : channel * (1 + amount))
            .toString(16).padStart(2, '0')).join('')}`;
    return { backgroundColor: color, backgroundImage: `linear-gradient(135deg, ${shade(0.42)} 0%, ${shade(0.16)} 28%, ${shade(-0.18)} 55%, ${shade(0.12)} 78%, ${shade(-0.28)} 100%)` };
}
