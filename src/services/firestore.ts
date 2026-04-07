/**
 * Firestore Service Layer
 *
 * Database Schema:
 *
 * Collection: users/{uid}
 *   - email: string
 *   - displayName: string
 *   - createdAt: number (timestamp)
 *   - lastLoginAt: number (timestamp)
 *
 * Subcollection: users/{uid}/habits/{habitId}
 *   - title: string
 *   - description: string
 *   - category: string (health | fitness | study | work | mindfulness | creative | social | nutrition)
 *   - frequency: string (daily | weekly)
 *   - color: string (hex color)
 *   - createdAt: number (timestamp)
 *   - userId: string
 *   - completions: map<string, boolean>  (key = "YYYY-MM-DD", value = true/false)
 *
 * Subcollection: users/{uid}/activityLog/{logId}
 *   - habitId: string
 *   - habitTitle: string
 *   - action: string (created | completed | uncompleted | deleted)
 *   - date: string (YYYY-MM-DD)
 *   - timestamp: number
 */

import {
  collection, doc, setDoc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, onSnapshot, serverTimestamp, Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── Models ──────────────────────────────────────────────────

export interface UserProfile {
  email: string;
  displayName: string;
  createdAt: number;
  lastLoginAt: number;
}

export interface HabitDoc {
  title: string;
  description: string;
  category: string;
  frequency: 'daily' | 'weekly';
  color: string;
  createdAt: number;
  userId: string;
  completions: Record<string, boolean>;
}

export interface ActivityLog {
  id?: string;
  habitId: string;
  habitTitle: string;
  action: 'created' | 'completed' | 'uncompleted' | 'deleted';
  date: string;
  timestamp: number;
}

// ─── User Profile Operations ─────────────────────────────────

/** Create or update user profile document on login/signup */
export async function upsertUserProfile(uid: string, email: string): Promise<void> {
  const userRef = doc(db, 'users', uid);

  try {
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      await updateDoc(userRef, { lastLoginAt: Date.now() });
    } else {
      const profile: UserProfile = {
        email,
        displayName: email.split('@')[0],
        createdAt: Date.now(),
        lastLoginAt: Date.now(),
      };
      await setDoc(userRef, profile);
    }
  } catch (e: any) {
    console.error('FIREBASE USER PROFILE ERROR:', e.code, e.message);
    console.error('Path: users/' + uid);
    throw e;
  }
}

/** Get user profile */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userSnap = await getDoc(doc(db, 'users', uid));
  return userSnap.exists() ? (userSnap.data() as UserProfile) : null;
}

// ─── Habit Operations ────────────────────────────────────────

/** Subscribe to user's habits in real-time. Returns unsubscribe function. */
export function subscribeToHabits(
  uid: string,
  onData: (habits: (HabitDoc & { id: string })[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  // Query without orderBy to avoid needing a composite index.
  // We sort client-side instead.
  const habitsRef = collection(db, 'users', uid, 'habits');
  const q = query(habitsRef);

  return onSnapshot(
    q,
    (snapshot) => {
      const habits = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as HabitDoc),
        completions: (d.data() as HabitDoc).completions || {},
      }));
      // Sort client-side: newest first
      habits.sort((a, b) => b.createdAt - a.createdAt);
      onData(habits);
    },
    (error) => {
      console.error('Firestore subscription error:', error);
      onError(error);
    }
  );
}

/** Add a new habit */
export async function createHabit(uid: string, data: Omit<HabitDoc, 'createdAt' | 'userId' | 'completions'>): Promise<string> {
  if (!uid) throw new Error('createHabit called with empty uid');

  const habitsRef = collection(db, 'users', uid, 'habits');
  const habitDoc: HabitDoc = {
    ...data,
    completions: {},
    createdAt: Date.now(),
    userId: uid,
  };

  let ref;
  try {
    ref = await addDoc(habitsRef, habitDoc);
  } catch (e: any) {
    console.error('FIREBASE WRITE ERROR:', e.code, e.message);
    console.error('Path:', `users/${uid}/habits`);
    console.error('Auth UID used:', uid);
    throw e;
  }

  // Log the activity (non-blocking — don't let logging failure break habit creation)
  logActivity(uid, {
    habitId: ref.id,
    habitTitle: data.title,
    action: 'created',
    date: new Date().toISOString().split('T')[0],
    timestamp: Date.now(),
  });

  return ref.id;
}

/** Delete a habit */
export async function removeHabit(uid: string, habitId: string, habitTitle: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'habits', habitId));

  await logActivity(uid, {
    habitId,
    habitTitle,
    action: 'deleted',
    date: new Date().toISOString().split('T')[0],
    timestamp: Date.now(),
  });
}

/** Toggle a habit's completion for a given date */
export async function toggleHabitCompletion(
  uid: string,
  habitId: string,
  habitTitle: string,
  date: string,
  currentlyCompleted: boolean
): Promise<void> {
  const habitRef = doc(db, 'users', uid, 'habits', habitId);
  await updateDoc(habitRef, {
    [`completions.${date}`]: !currentlyCompleted,
  });

  await logActivity(uid, {
    habitId,
    habitTitle,
    action: currentlyCompleted ? 'uncompleted' : 'completed',
    date,
    timestamp: Date.now(),
  });
}

// ─── Activity Log Operations ─────────────────────────────────

/** Log a user activity */
async function logActivity(uid: string, log: ActivityLog): Promise<void> {
  try {
    const logsRef = collection(db, 'users', uid, 'activityLog');
    await addDoc(logsRef, log);
  } catch (e) {
    // Activity logging is non-critical — don't break the app if it fails
    console.warn('Failed to log activity:', e);
  }
}

/** Get recent activity logs */
export function subscribeToActivityLog(
  uid: string,
  onData: (logs: ActivityLog[]) => void,
  limit: number = 50
): Unsubscribe {
  const logsRef = collection(db, 'users', uid, 'activityLog');
  const q = query(logsRef);

  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as ActivityLog),
    }));
    // Sort client-side: newest first
    logs.sort((a, b) => b.timestamp - a.timestamp);
    onData(logs.slice(0, limit));
  });
}
