import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppInput } from '../src/components/AppInput';

describe('AppInput', () => {
  it('shows the label and forwards typed text', async () => {
    const onChangeText = jest.fn();
    await render(<AppInput label="Topic" placeholder="e.g. Derivatives" onChangeText={onChangeText} />);

    expect(screen.getByText('Topic')).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. Derivatives'), 'Derivatives');
    expect(onChangeText).toHaveBeenCalledWith('Derivatives');
  });

  it('shows the validation error instead of the hint', async () => {
    await render(<AppInput label="Email" error="Enter a valid email address." hint="We never share it." />);

    expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.queryByText('We never share it.')).toBeNull();
  });

  it('marks required fields with an asterisk', async () => {
    await render(<AppInput label="Student ID" required />);
    expect(screen.getByText('*')).toBeTruthy();
  });
});
