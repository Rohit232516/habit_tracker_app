import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: "AIzaSyDIWV4ulUINQRS-Cv88BiK1eQAhDF0XUQU",
  authDomain: "dailysync-c45b0.firebaseapp.com",
  projectId: "dailysync-c45b0",
  storageBucket: "dailysync-c45b0.firebasestorage.app",
  messagingSenderId: "302095199180",
  appId: "1:302095199180:web:a07509489e0c5ed3404b69"
};

const app = initializeApp(firebaseConfig);

function createAuth() {
  if (Platform.OS === 'web') {
    const { getAuth } = require("firebase/auth");
    return getAuth(app);
  }
  // Native (iOS/Android) — use AsyncStorage persistence
  const { initializeAuth, getReactNativePersistence } = require("@firebase/auth");
  const AsyncStorage = require("@react-native-async-storage/async-storage").default;
  return initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
}

export const auth = createAuth();
export const db = getFirestore(app);
