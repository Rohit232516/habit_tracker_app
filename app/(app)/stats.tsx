import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, StatusBar } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, HABIT_CATEGORIES } from '../../src/theme/colors';
import { useHabits, getDateKey } from '../../src/context/HabitContext';
import { WeeklyChart } from '../../src/components/WeeklyChart';
import { StreakCard } from '../../src/components/StreakCard';
import { LoadingScreen } from '../../src/components/LoadingScreen';

export default function StatsScreen() {
  const { habits, loading, getStreak, getCompletionRate } = useHabits();

  // ─── Computed Statistics ──────────────────────────────────
  const stats = useMemo(() => {
    if (habits.length === 0) {
      return {
        totalHabits: 0,
        todayCompleted: 0,
        weeklyAvg: 0,
        bestStreak: 0,
        bestHabit: null as null | { title: string; rate: number; color: string },
        categoryBreakdown: [] as { key: string; label: string; color: string; count: number }[],
        monthlyData: [] as { week: string; rate: number }[],
      };
    }

    const today = getDateKey();
    const todayCompleted = habits.filter((h) => h.completions?.[today]).length;

    // Weekly average
    const weeklyRates = habits.map((h) => getCompletionRate(h.id, 7));
    const weeklyAvg = Math.round(weeklyRates.reduce((a, b) => a + b, 0) / habits.length);

    // Best streak
    const streaks = habits.map((h) => ({ habit: h, streak: getStreak(h.id) }));
    const bestStreakEntry = streaks.reduce((best, curr) =>
      curr.streak > best.streak ? curr : best
    );

    // Best performing habit (7-day rate)
    const rates = habits.map((h) => ({
      title: h.title,
      rate: getCompletionRate(h.id, 7),
      color: h.color,
    }));
    const bestHabit = rates.reduce((best, curr) => (curr.rate > best.rate ? curr : best));

    // Category breakdown
    const catMap = new Map<string, number>();
    habits.forEach((h) => catMap.set(h.category, (catMap.get(h.category) || 0) + 1));
    const categoryBreakdown = Array.from(catMap.entries()).map(([key, count]) => {
      const info = HABIT_CATEGORIES.find((c) => c.key === key);
      return {
        key,
        label: info?.label || key,
        color: info?.color || colors.primary,
        count,
      };
    }).sort((a, b) => b.count - a.count);

    // Monthly data (last 4 weeks)
    const monthlyData = [];
    for (let w = 3; w >= 0; w--) {
      let totalCompletions = 0;
      let totalPossible = 0;
      for (let d = 0; d < 7; d++) {
        const date = new Date();
        date.setDate(date.getDate() - (w * 7 + d));
        const key = getDateKey(date);
        habits.forEach((h) => {
          totalPossible++;
          if (h.completions?.[key]) totalCompletions++;
        });
      }
      const rate = totalPossible > 0 ? Math.round((totalCompletions / totalPossible) * 100) : 0;
      monthlyData.push({ week: `Week ${4 - w}`, rate });
    }

    return {
      totalHabits: habits.length,
      todayCompleted,
      weeklyAvg,
      bestStreak: bestStreakEntry.streak,
      bestHabit,
      categoryBreakdown,
      monthlyData,
    };
  }, [habits, getStreak, getCompletionRate]);

  if (loading) return <LoadingScreen />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Summary Cards */}
        <Animated.View entering={FadeInUp.delay(100)} style={styles.cardsRow}>
          <StreakCard
            label="Today Done"
            value={stats.todayCompleted}
            total={stats.totalHabits}
            icon="checkmark-circle"
            iconColor={colors.success}
          />
          <View style={{ width: 12 }} />
          <StreakCard
            label="Weekly Avg"
            value={stats.weeklyAvg}
            icon="analytics"
            iconColor={colors.accent}
            suffix="%"
          />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200)} style={styles.cardsRow}>
          <StreakCard
            label="Best Streak"
            value={stats.bestStreak}
            icon="flame"
            iconColor={colors.warning}
            suffix=" days"
          />
          <View style={{ width: 12 }} />
          <StreakCard
            label="Total Habits"
            value={stats.totalHabits}
            icon="list"
            iconColor={colors.primaryLight}
          />
        </Animated.View>

        {/* Weekly Chart */}
        <Animated.View entering={FadeInUp.delay(300)}>
          <WeeklyChart title="Completions This Week" />
        </Animated.View>

        {/* Best Habit */}
        {stats.bestHabit && stats.bestHabit.rate > 0 && (
          <Animated.View entering={FadeInUp.delay(400)} style={styles.bestHabitCard}>
            <Ionicons name="trophy" size={24} color={colors.warning} />
            <View style={styles.bestHabitInfo}>
              <Text style={styles.bestHabitTitle}>Top Performing Habit</Text>
              <Text style={styles.bestHabitName}>{stats.bestHabit.title}</Text>
            </View>
            <View style={[styles.rateBadge, { backgroundColor: stats.bestHabit.color + '30' }]}>
              <Text style={[styles.rateText, { color: stats.bestHabit.color }]}>
                {stats.bestHabit.rate}%
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Monthly Trend */}
        {stats.monthlyData.length > 0 && (
          <Animated.View entering={FadeInUp.delay(500)} style={styles.monthlyCard}>
            <Text style={styles.sectionTitle}>Monthly Trend</Text>
            {stats.monthlyData.map((week) => (
              <View key={week.week} style={styles.monthlyRow}>
                <Text style={styles.monthlyLabel}>{week.week}</Text>
                <View style={styles.monthlyBarBg}>
                  <View
                    style={[styles.monthlyBarFill, { width: `${week.rate}%` }]}
                  />
                </View>
                <Text style={styles.monthlyRate}>{week.rate}%</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Category Breakdown */}
        {stats.categoryBreakdown.length > 0 && (
          <Animated.View entering={FadeInUp.delay(600)} style={styles.categoryCard}>
            <Text style={styles.sectionTitle}>By Category</Text>
            {stats.categoryBreakdown.map((cat) => (
              <View key={cat.key} style={styles.categoryRow}>
                <View style={[styles.categoryDot, { backgroundColor: cat.color }]} />
                <Text style={styles.categoryLabel}>{cat.label}</Text>
                <Text style={styles.categoryCount}>{cat.count} habit{cat.count !== 1 ? 's' : ''}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Empty State */}
        {habits.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="bar-chart-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No data yet</Text>
            <Text style={styles.emptySubtitle}>
              Add habits and start tracking to see your statistics here
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  cardsRow: {
    flexDirection: 'row',
  },
  bestHabitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  bestHabitInfo: {
    flex: 1,
  },
  bestHabitTitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  bestHabitName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  rateBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  rateText: {
    fontSize: 16,
    fontWeight: '800',
  },
  monthlyCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  monthlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  monthlyLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    width: 55,
  },
  monthlyBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  monthlyBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  monthlyRate: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    width: 38,
    textAlign: 'right',
  },
  categoryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  categoryCount: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 48,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
