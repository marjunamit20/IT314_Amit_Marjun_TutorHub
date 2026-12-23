import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorBoundary } from '../src/components/ErrorBoundary';

let shouldThrow = true;

function FlakyChild() {
  if (shouldThrow) throw new Error('Test render failure');
  return <Text>Safe content</Text>;
}

describe('ErrorBoundary', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    shouldThrow = true;
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('renders children when there is no error', async () => {
    await render(
      <ErrorBoundary>
        <Text>Hello TutorHub</Text>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Hello TutorHub')).toBeTruthy();
  });

  it('shows a fallback instead of crashing and recovers on retry', async () => {
    await render(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>,
    );

    expect(screen.getByText('TutorHub hit a snag')).toBeTruthy();
    expect(screen.queryByText('Safe content')).toBeNull();

    // The problem is fixed, then the user taps "Try again".
    shouldThrow = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Safe content')).toBeTruthy();
    expect(screen.queryByText('TutorHub hit a snag')).toBeNull();
  });
});
