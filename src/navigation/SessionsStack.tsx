import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BookSessionScreen } from '../screens/BookSessionScreen';
import { SessionDetailsScreen } from '../screens/SessionDetailsScreen';
import { SessionsScreen } from '../screens/SessionsScreen';
import { colors } from '../theme';
import type { SessionsStackParamList } from './types';
const Stack = createNativeStackNavigator<SessionsStackParamList>();
export function SessionsStack() {
  return <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.primary }, headerTintColor: colors.white, headerTitleStyle: { fontWeight: '700' }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="SessionsList" component={SessionsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="SessionDetails" component={SessionDetailsScreen} options={({ route }) => ({ title: 'Session Details' })} />
    <Stack.Screen name="BookSession" component={BookSessionScreen} options={{ title: 'Book Session', presentation: 'modal', gestureEnabled: true }} />
  </Stack.Navigator>;
}
