import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// @ts-expect-error: RN-specific bundle exports getReactNativePersistence at runtime
import { initializeAuth, getReactNativePersistence } from "@firebase/auth/dist/rn/index.js";

const firebaseConfig = {
  apiKey: "AIzaSyDIWV4ulUINQRS-Cv88BiK1eQAhDF0XUQU",
  authDomain: "dailysync-c45b0.firebaseapp.com",
  projectId: "dailysync-c45b0",
  storageBucket: "dailysync-c45b0.firebasestorage.app",
  messagingSenderId: "302095199180",
  appId: "1:302095199180:web:a07509489e0c5ed3404b69"
};

const app = initializeApp(firebaseConfig);

// Persist auth session in AsyncStorage and properly attach auth tokens to Firestore
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
