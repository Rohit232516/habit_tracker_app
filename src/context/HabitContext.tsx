import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { Storage } from '../utils/storage';
import {
  subscribeToHabits, createHabit, removeHabit, toggleHabitCompletion,
  type HabitDoc,
} from '../services/firestore';

// ─── Types ──────────────────────────────────────────────────────
export interface Habit extends HabitDoc {
  id: string;
}

interface HabitContextType {
  habits: Habit[];
  loading: boolean;
  addHabit: (data: Omit<HabitDoc, 'createdAt' | 'userId' | 'completions'>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleCompletion: (habitId: string, date: string) => Promise<void>;
  getCompletionRate: (habitId: string, days: number) => number;
  getStreak: (habitId: string) => number;
  getTodayCompletedCount: () => number;
  getTodayTotalCount: () => number;
}

const HabitContext = createContext<HabitContextType>({
  habits: [],
  loading: true,
  addHabit: async () => {},
  deleteHabit: async () => {},
  toggleCompletion: async () => {},
  getCompletionRate: () => 0,
  getStreak: () => 0,
  getTodayCompletedCount: () => 0,
  getTodayTotalCount: () => 0,
});

export const useHabits = () => useContext(HabitContext);

// Helper: get date as YYYY-MM-DD
export const getDateKey = (date: Date = new Date()) => {
  return date.toISOString().split('T')[0];
};

export const HabitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  // ─── Real-time Firestore subscription ──────────────────────
  useEffect(() => {
    if (!user) {
      setHabits([]);
      setLoading(false);
      return;
    }

    // Load cached data first so UI isn't empty while Firestore connects
    const loadCache = async () => {
      const cached = await Storage.getLocal(`habits_${user.uid}`);
      if (cached) setHabits(cached);
    };
    loadCache();

    // Subscribe to Firestore — uses the service layer which sorts client-side
    // (no orderBy in the query = no composite index required)
    const unsubscribe = subscribeToHabits(
      user.uid,
      (data) => {
        setHabits(data);
        Storage.saveLocal(`habits_${user.uid}`, data);
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load habits from Firestore:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user]);

  // ─── Actions (delegated to service layer) ──────────────────
  const addHabit = useCallback(
    async (data: Omit<HabitDoc, 'createdAt' | 'userId' | 'completions'>) => {
      if (!user) return;
      try {
        await createHabit(user.uid, data);
      } catch (e) {
        console.error('Error adding habit:', e);
      }
    },
    [user]
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        const habit = habits.find((h) => h.id === id);
        await removeHabit(user.uid, id, habit?.title || '');
      } catch (e) {
        console.error('Error deleting habit:', e);
      }
    },
    [user, habits]
  );

  const toggleCompletion = useCallback(
    async (habitId: string, date: string) => {
      if (!user) return;
      try {
        const habit = habits.find((h) => h.id === habitId);
        if (!habit) return;
        const current = habit.completions?.[date] || false;
        await toggleHabitCompletion(user.uid, habitId, habit.title, date, current);
      } catch (e) {
        console.error('Error toggling completion:', e);
      }
    },
    [user, habits]
  );

  // ─── Computed helpers ──────────────────────────────────────
  const getCompletionRate = useCallback(
    (habitId: string, days: number) => {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return 0;
      let completed = 0;
      const today = new Date();
      for (let i = 0; i < days; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = getDateKey(d);
        if (habit.completions?.[key]) completed++;
      }
      return Math.round((completed / days) * 100);
    },
    [habits]
  );

  const getStreak = useCallback(
    (habitId: string) => {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return 0;
      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 365; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = getDateKey(d);
        if (habit.completions?.[key]) {
          streak++;
        } else {
          break;
        }
      }
      return streak;
    },
    [habits]
  );

  const getTodayCompletedCount = useCallback(() => {
    const today = getDateKey();
    return habits.filter((h) => h.completions?.[today]).length;
  }, [habits]);

  const getTodayTotalCount = useCallback(() => {
    return habits.length;
  }, [habits]);

  return (
    <HabitContext.Provider
      value={{
        habits,
        loading,
        addHabit,
        deleteHabit,
        toggleCompletion,
        getCompletionRate,
        getStreak,
        getTodayCompletedCount,
        getTodayTotalCount,
      }}
    >
      {children}
    </HabitContext.Provider>
  );
};
