import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MyBookingsScreen } from '../screens/MyBookingsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { colors } from '../theme';
import { useAuthStore } from '../stores/authStore';
import { useBookings } from '../hooks/useBookings';
import { SessionsStack } from './SessionsStack';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { active: IoniconName; inactive: IoniconName }> = {
  SessionsTab: { active: 'calendar', inactive: 'calendar-outline' },
  MyBookingsTab: { active: 'bookmarks', inactive: 'bookmarks-outline' },
  ProfileTab: { active: 'person', inactive: 'person-outline' },
};

export function MainTabs() {
  const user = useAuthStore((state) => state.user);
  const { data: bookings = [] } = useBookings(user?.id);
  const activeBookingCount = bookings.filter((booking) => booking.status === 'confirmed').length;
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          return <Ionicons name={focused ? icons.active : icons.inactive} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="SessionsTab" component={SessionsStack} options={{ title: 'Sessions' }} />
      <Tab.Screen name="MyBookingsTab" component={MyBookingsScreen} options={{ title: 'My Bookings', tabBarBadge: activeBookingCount > 0 ? activeBookingCount : undefined, tabBarBadgeStyle: styles.badge }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  badge: { backgroundColor: colors.accent, color: colors.white, fontWeight: '800' },
});
