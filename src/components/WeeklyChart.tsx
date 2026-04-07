import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { useHabits, getDateKey } from '../context/HabitContext';

interface WeeklyChartProps {
  title?: string;
}

export const WeeklyChart: React.FC<WeeklyChartProps> = React.memo(({ title = 'This Week' }) => {
  const { habits } = useHabits();

  // Calculate completion data for last 7 days
  const chartData = [];
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    const total = habits.length || 1;
    const completed = habits.filter((h) => h.completions?.[key]).length;
    const percentage = Math.round((completed / total) * 100);
    chartData.push({
      label: dayLabels[d.getDay()],
      percentage,
      completed,
      total: habits.length,
      isToday: i === 0,
    });
  }

  const maxPercent = Math.max(...chartData.map((d) => d.percentage), 1);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.chartRow}>
        {chartData.map((day, idx) => (
          <AnimatedBar
            key={day.label}
            label={day.label}
            percentage={day.percentage}
            maxPercent={maxPercent}
            isToday={day.isToday}
            index={idx}
            completed={day.completed}
          />
        ))}
      </View>
    </View>
  );
});

// Each bar is a separate animated component
const AnimatedBar: React.FC<{
  label: string;
  percentage: number;
  maxPercent: number;
  isToday: boolean;
  index: number;
  completed: number;
}> = React.memo(({ label, percentage, maxPercent, isToday, index, completed }) => {
  const height = useSharedValue(0);

  useEffect(() => {
    const targetHeight = maxPercent > 0 ? (percentage / 100) * 120 : 0;
    height.value = withDelay(
      index * 100,
      withTiming(Math.max(targetHeight, 4), { duration: 600, easing: Easing.out(Easing.cubic) })
    );
  }, [percentage, maxPercent]);

  const barStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <View style={styles.barCol}>
      <Text style={styles.barValue}>{completed}</Text>
      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barFill,
            barStyle,
            { backgroundColor: isToday ? colors.primary : colors.primaryLight },
            isToday && styles.barToday,
          ]}
        />
      </View>
      <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>{label}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  chartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barValue: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
    fontWeight: '600',
  },
  barTrack: {
    width: 28,
    height: 120,
    backgroundColor: colors.border,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
    minHeight: 4,
  },
  barToday: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  barLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
    fontWeight: '600',
  },
  barLabelToday: {
    color: colors.primary,
    fontWeight: '800',
  },
});
