import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type SessionsStackParamList = {
  SessionsList: undefined;
  SessionDetails: { sessionId: string };
  BookSession: { sessionId: string };
};

export type MainTabParamList = {
  SessionsTab: NavigatorScreenParams<SessionsStackParamList>;
  MyBookingsTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};
