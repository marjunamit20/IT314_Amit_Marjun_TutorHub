import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppButton } from '../src/components/AppButton';

describe('AppButton', () => {
  it('renders its title and handles presses', async () => {
    const onPress = jest.fn();
    await render(<AppButton title="Book this session" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Book this session' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<AppButton title="Confirm booking" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm booking' }).props.accessibilityState.disabled).toBe(true);
  });

  it('hides the title and blocks presses while loading', async () => {
    const onPress = jest.fn();
    await render(<AppButton title="Log in" onPress={onPress} loading />);

    expect(screen.queryByText('Log in')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
