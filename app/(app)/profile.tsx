import React, { useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, StatusBar } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useHabits, getDateKey } from '../../src/context/HabitContext';
import { colors } from '../../src/theme/colors';
import { CustomButton } from '../../src/components/CustomButton';
import { auth } from '../../src/config/firebase';

export default function ProfileScreen() {
  const { user } = useAuth();
  const { habits, getStreak, getCompletionRate } = useHabits();

  const profileStats = useMemo(() => {
    const totalHabits = habits.length;
    const today = getDateKey();
    const todayCompleted = habits.filter((h) => h.completions?.[today]).length;

    // Total completions ever
    let totalCompletions = 0;
    habits.forEach((h) => {
      totalCompletions += Object.values(h.completions || {}).filter(Boolean).length;
    });

    // Best streak
    const bestStreak = habits.reduce((max, h) => Math.max(max, getStreak(h.id)), 0);

    // Days since joined
    const earliestCreated = habits.length > 0
      ? Math.min(...habits.map((h) => h.createdAt))
      : Date.now();
    const daysSinceJoined = Math.max(1, Math.ceil((Date.now() - earliestCreated) / (1000 * 60 * 60 * 24)));

    return { totalHabits, todayCompleted, totalCompletions, bestStreak, daysSinceJoined };
  }, [habits, getStreak]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Avatar & Info */}
        <Animated.View entering={FadeInUp.delay(100)} style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={styles.email}>{user?.email}</Text>
          <Text style={styles.uid}>UID: {user?.uid?.slice(0, 12)}...</Text>
          <View style={styles.verifiedRow}>
            <Ionicons
              name={user?.emailVerified ? 'checkmark-circle' : 'alert-circle'}
              size={16}
              color={user?.emailVerified ? colors.success : colors.warning}
            />
            <Text style={styles.verifiedText}>
              {user?.emailVerified ? 'Email Verified' : 'Email Not Verified'}
            </Text>
          </View>
        </Animated.View>

        {/* Stats Grid */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.statsGrid}>
          <StatBox icon="list" color={colors.primaryLight} label="Total Habits" value={profileStats.totalHabits} />
          <StatBox icon="checkmark-done" color={colors.success} label="Completions" value={profileStats.totalCompletions} />
          <StatBox icon="flame" color={colors.warning} label="Best Streak" value={`${profileStats.bestStreak}d`} />
          <StatBox icon="calendar" color={colors.accent} label="Active Days" value={profileStats.daysSinceJoined} />
        </Animated.View>

        {/* Sign Out */}
        <Animated.View entering={FadeInUp.delay(300)} style={styles.signOutContainer}>
          <CustomButton
            title="Sign Out"
            variant="outline"
            onPress={() => auth.signOut()}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const StatBox: React.FC<{ icon: string; color: string; label: string; value: string | number }> = ({
  icon, color, label, value,
}) => (
  <View style={styles.statBox}>
    <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon as any} size={20} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    color: '#000',
    fontWeight: '800',
  },
  email: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  uid: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 20,
  },
  statBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    width: '47%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  signOutContainer: {
    marginTop: 24,
  },
});
