import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, Easing, interpolateColor,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

interface StreakCardProps {
  label: string;
  value: number;
  total?: number;
  icon: string;
  iconColor: string;
  suffix?: string;
}

export const StreakCard: React.FC<StreakCardProps> = React.memo(
  ({ label, value, total, icon, iconColor, suffix = '' }) => {
    const progress = useSharedValue(0);

    useEffect(() => {
      const target = total && total > 0 ? value / total : value > 0 ? 1 : 0;
      progress.value = withTiming(Math.min(target, 1), {
        duration: 800,
        easing: Easing.out(Easing.cubic),
      });
    }, [value, total]);

    const fillStyle = useAnimatedStyle(() => ({
      width: `${progress.value * 100}%`,
    }));

    return (
      <View style={styles.card}>
        <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
          <Ionicons name={icon as any} size={22} color={iconColor} />
        </View>
        <Text style={styles.value}>
          {value}{total !== undefined ? `/${total}` : ''}{suffix}
        </Text>
        <Text style={styles.label}>{label}</Text>
        {total !== undefined && (
          <View style={styles.barBg}>
            <Animated.View style={[styles.barFill, fillStyle, { backgroundColor: iconColor }]} />
          </View>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '500',
  },
  barBg: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    marginTop: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
  },
});
