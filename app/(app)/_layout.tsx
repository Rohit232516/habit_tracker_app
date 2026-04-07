import { Drawer } from 'expo-router/drawer';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { useAuth } from '../../src/context/AuthContext';
import { Pressable, Text } from 'react-native';
import { auth } from '../../src/config/firebase';

export default function DrawerLayout() {
  const { user } = useAuth();

  return (
    <Drawer
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        drawerStyle: { backgroundColor: colors.surface },
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.textSecondary,
        drawerActiveBackgroundColor: colors.primary + '15',
        drawerItemStyle: { borderRadius: 12, marginHorizontal: 8 },
        drawerLabelStyle: { fontWeight: '600', marginLeft: -8 },
        headerRight: () => (
          <Pressable onPress={() => auth.signOut()} style={{ marginRight: 16 }}>
            <Ionicons name="log-out-outline" size={22} color={colors.error} />
          </Pressable>
        ),
      }}
    >
      <Drawer.Screen
        name="home"
        options={{
          drawerLabel: 'My Habits',
          title: 'Habit Tracker',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="leaf" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="stats"
        options={{
          drawerLabel: 'Statistics',
          title: 'Statistics',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="bar-chart" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="profile"
        options={{
          drawerLabel: 'Profile',
          title: 'My Profile',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="chat"
        options={{
          drawerLabel: 'Assistant',
          title: 'Habit Assistant',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles" size={size} color={color} />
          ),
        }}
      />
    </Drawer>
  );
}
