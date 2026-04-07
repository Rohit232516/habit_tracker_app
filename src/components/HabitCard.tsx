import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { Habit, getDateKey, useHabits } from '../context/HabitContext';

interface HabitCardProps {
  habit: Habit;
  index: number;
  onDelete: (id: string) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const HabitCard: React.FC<HabitCardProps> = React.memo(({ habit, index, onDelete }) => {
  const { toggleCompletion, getStreak, getCompletionRate } = useHabits();
  const today = getDateKey();
  const isCompletedToday = habit.completions?.[today] || false;
  const streak = getStreak(habit.id);
  const weeklyRate = getCompletionRate(habit.id, 7);

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleToggle = useCallback(() => {
    scale.value = withSpring(0.95, {}, () => {
      scale.value = withSpring(1);
    });
    toggleCompletion(habit.id, today);
  }, [habit.id, today, toggleCompletion, scale]);

  // Last 7 days mini dots
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    last7Days.push({
      key,
      completed: habit.completions?.[key] || false,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()],
    });
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()} exiting={FadeOut}>
      <AnimatedPressable style={[styles.card, animatedStyle]} onPress={handleToggle}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.categoryDot, { backgroundColor: habit.color }]} />
          <View style={styles.headerText}>
            <Text style={[styles.title, isCompletedToday && styles.titleCompleted]} numberOfLines={1}>
              {habit.title}
            </Text>
            <Text style={styles.subtitle}>{habit.category} · {habit.frequency}</Text>
          </View>
          <Pressable
            style={[styles.checkCircle, isCompletedToday && { backgroundColor: habit.color, borderColor: habit.color }]}
            onPress={handleToggle}
          >
            {isCompletedToday && <Ionicons name="checkmark" size={18} color="#000" />}
          </Pressable>
        </View>

        {/* Description */}
        {habit.description ? (
          <Text style={styles.description} numberOfLines={2}>{habit.description}</Text>
        ) : null}

        {/* Weekly dots */}
        <View style={styles.dotsRow}>
          {last7Days.map((day) => (
            <View key={day.key} style={styles.dotCol}>
              <Text style={styles.dotLabel}>{day.label}</Text>
              <View
                style={[
                  styles.dot,
                  day.completed
                    ? { backgroundColor: habit.color }
                    : { backgroundColor: colors.border },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Footer stats */}
        <View style={styles.footer}>
          <View style={styles.stat}>
            <Ionicons name="flame" size={14} color={colors.warning} />
            <Text style={styles.statText}>{streak} day streak</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="trending-up" size={14} color={colors.success} />
            <Text style={styles.statText}>{weeklyRate}% this week</Text>
          </View>
          <Pressable onPress={() => onDelete(habit.id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={16} color={colors.error} />
          </Pressable>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 10,
    lineHeight: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  dotCol: {
    alignItems: 'center',
    gap: 4,
  },
  dotLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
