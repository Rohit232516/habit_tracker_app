import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, SafeAreaView, StatusBar, Alert,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, HABIT_CATEGORIES } from '../../src/theme/colors';
import { useHabits, getDateKey, Habit } from '../../src/context/HabitContext';
import { HabitCard } from '../../src/components/HabitCard';
import { StreakCard } from '../../src/components/StreakCard';
import { AddHabitModal } from '../../src/components/AddHabitModal';
import { LoadingScreen } from '../../src/components/LoadingScreen';

// ─── Motivational Quote (API Integration via Fetch) ─────────
const FALLBACK_QUOTES = [
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Small daily improvements are the key to staggering long-term results.', author: 'Unknown' },
  { text: 'We are what we repeatedly do. Excellence is not an act, but a habit.', author: 'Aristotle' },
  { text: "Success is the sum of small efforts repeated day in and day out.", author: 'Robert Collier' },
  { text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun' },
];

const useQuote = () => {
  const [quote, setQuote] = useState(FALLBACK_QUOTES[0]);

  useEffect(() => {
    let cancelled = false;
    const fetchQuote = async () => {
      try {
        const res = await fetch('https://dummyjson.com/quotes/random');
        const data = await res.json();
        if (!cancelled && data?.quote) {
          setQuote({ text: data.quote, author: data.author });
        }
      } catch {
        if (!cancelled) {
          const rand = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
          setQuote(rand);
        }
      }
    };
    fetchQuote();
    return () => { cancelled = true; };
  }, []);

  return quote;
};

// ─── Home Screen ────────────────────────────────────────────
export default function HomeScreen() {
  const { habits, loading, deleteHabit, getTodayCompletedCount, getTodayTotalCount } = useHabits();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const quote = useQuote();

  const todayCompleted = getTodayCompletedCount();
  const todayTotal = getTodayTotalCount();
  const todayPercentage = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

  // Best streak across all habits
  const { getStreak } = useHabits();
  const bestStreak = useMemo(() => {
    return habits.reduce((max, h) => Math.max(max, getStreak(h.id)), 0);
  }, [habits, getStreak]);

  // Filter habits by category
  const filteredHabits = useMemo(() => {
    if (selectedFilter === 'all') return habits;
    return habits.filter((h) => h.category === selectedFilter);
  }, [habits, selectedFilter]);

  // Get active category filters (only ones that have habits)
  const activeCategories = useMemo(() => {
    const cats = new Set(habits.map((h) => h.category));
    return ['all', ...Array.from(cats)];
  }, [habits]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete Habit', 'Are you sure you want to delete this habit?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteHabit(id) },
      ]);
    },
    [deleteHabit]
  );

  const renderHabit = useCallback(
    ({ item, index }: { item: Habit; index: number }) => (
      <HabitCard habit={item} index={index} onDelete={handleDelete} />
    ),
    [handleDelete]
  );

  const keyExtractor = useCallback((item: Habit) => item.id, []);

  if (loading) return <LoadingScreen />;

  const today = new Date();
  const dateString = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <FlatList
        data={filteredHabits}
        keyExtractor={keyExtractor}
        renderItem={renderHabit}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Date & Quote */}
            <Animated.View entering={FadeInUp.delay(100)}>
              <Text style={styles.dateText}>{dateString}</Text>
              <View style={styles.quoteCard}>
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.primaryLight} />
                <Text style={styles.quoteText}>"{quote.text}"</Text>
                <Text style={styles.quoteAuthor}>— {quote.author}</Text>
              </View>
            </Animated.View>

            {/* Stats Row */}
            <Animated.View entering={FadeInUp.delay(200)} style={styles.statsRow}>
              <StreakCard
                label="Today"
                value={todayCompleted}
                total={todayTotal}
                icon="checkmark-circle"
                iconColor={colors.success}
              />
              <View style={{ width: 12 }} />
              <StreakCard
                label="Best Streak"
                value={bestStreak}
                icon="flame"
                iconColor={colors.warning}
                suffix=" days"
              />
            </Animated.View>

            {/* Overall Progress */}
            {todayTotal > 0 && (
              <Animated.View entering={FadeInUp.delay(300)} style={styles.progressSection}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Today's Progress</Text>
                  <Text style={styles.progressPercent}>{todayPercentage}%</Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${todayPercentage}%` }]} />
                </View>
              </Animated.View>
            )}

            {/* Category Filter */}
            {habits.length > 0 && (
              <Animated.View entering={FadeInUp.delay(400)}>
                <FlatList
                  data={activeCategories}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterRow}
                  keyExtractor={(item) => item}
                  renderItem={({ item: cat }) => {
                    const isActive = selectedFilter === cat;
                    const catInfo = HABIT_CATEGORIES.find((c) => c.key === cat);
                    return (
                      <Pressable
                        style={[styles.filterChip, isActive && styles.filterChipActive]}
                        onPress={() => setSelectedFilter(cat)}
                      >
                        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                          {cat === 'all' ? 'All' : catInfo?.label || cat}
                        </Text>
                      </Pressable>
                    );
                  }}
                />
              </Animated.View>
            )}

            {/* Section Title */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {selectedFilter === 'all' ? 'My Habits' : HABIT_CATEGORIES.find(c => c.key === selectedFilter)?.label || selectedFilter}
              </Text>
              <Text style={styles.sectionCount}>{filteredHabits.length}</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="leaf-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the + button to create your first habit
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#000" />
      </Pressable>

      <AddHabitModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  dateText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  quoteCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  quoteText: {
    fontSize: 14,
    color: colors.text,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  quoteAuthor: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'right',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  progressSection: {
    marginTop: 16,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  filterTextActive: {
    color: '#000',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  sectionCount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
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
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
