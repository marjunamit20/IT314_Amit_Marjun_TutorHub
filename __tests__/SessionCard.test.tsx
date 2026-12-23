import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SessionCard } from '../src/components/SessionCard';
import { SAMPLE_SESSIONS } from '../src/data/sessions';

const session = SAMPLE_SESSIONS[0];

describe('SessionCard', () => {
  it('shows the session title, subject, tutor, schedule, and room', async () => {
    await render(<SessionCard session={session} onPress={jest.fn()} />);

    expect(screen.getByText('Calculus I: Limits & Derivatives')).toBeTruthy();
    expect(screen.getByText('Prof. Elena Reyes')).toBeTruthy();
    // "Mathematics" appears on the category badge and as the tutor's department.
    expect(screen.getAllByText('Mathematics')).toHaveLength(2);
    expect(screen.getByText('Monday · 2:00 PM – 4:00 PM')).toBeTruthy();
    expect(screen.getByText('Library Study Room 2 · Main Library, 2nd Floor')).toBeTruthy();
  });

  it('shows the seats left based on capacity and enrolled', async () => {
    await render(<SessionCard session={session} onPress={jest.fn()} />);
    // capacity 12, enrolled 7
    expect(screen.getByText('5 seats left')).toBeTruthy();
    expect(screen.getByText('7/12 booked')).toBeTruthy();
  });

  it('calls onPress with the session when tapped', async () => {
    const onPress = jest.fn();
    await render(<SessionCard session={session} onPress={onPress} />);

    await fireEvent.press(screen.getByTestId(`session-card-${session.id}`));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith(session);
  });

  it('shows a Full label when no seats are left', async () => {
    const fullSession = { ...session, enrolled: session.capacity };
    await render(<SessionCard session={fullSession} onPress={jest.fn()} />);

    expect(screen.getByText('Full')).toBeTruthy();
    expect(screen.queryByText('0 seats left')).toBeNull();
  });
});
