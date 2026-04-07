import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const Storage = {
  // Save sensitive data (e.g., Auth tokens)
  async saveSecure(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (e) {
      console.error('Error saving secure data', e);
    }
  },

  // Get sensitive data
  async getSecure(key: string) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (e) {
      console.error('Error getting secure data', e);
      return null;
    }
  },

  // Remove sensitive data
  async removeSecure(key: string) {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (e) {
      console.error('Error deleting secure data', e);
    }
  },

  // Save non-sensitive data (e.g., offline tasks cache)
  async saveLocal(key: string, value: any) {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
      console.error('Error saving local data', e);
    }
  },

  // Get non-sensitive data
  async getLocal(key: string) {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (e) {
      console.error('Error getting local data', e);
      return null;
    }
  }
};
