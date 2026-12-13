import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { LoginPage } from './LoginPage';
import { SignupPage } from './SignupPage';

const loginMock = vi.fn();
const registerMock = vi.fn();

vi.mock('../../api/authApi', () => ({
  useLoginMutation: () => [loginMock, { isLoading: false }],
  useRegisterMutation: () => [registerMock, { isLoading: false }]
}));

describe('Authentication forms', () => {
  beforeEach(() => {
    loginMock.mockReset();
    registerMock.mockReset();
  });

  it('submits login credentials and stores returned auth session', async () => {
    const user = userEvent.setup();
    loginMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          token: 'jwt-token-123',
          user: {
            id: 'u-1',
            name: 'Demo User',
            email: 'demo@example.com',
            role: 'user',
            createdAt: '2026-12-13T00:00:00.000Z'
          }
        })
    });

    const { store } = renderWithProviders(<LoginPage />);
    await user.type(screen.getByLabelText(/email address/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Demo123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith({ email: 'demo@example.com', password: 'Demo123!' });
    expect(store.getState().auth.token).toBe('jwt-token-123');
    expect(store.getState().auth.user?.email).toBe('demo@example.com');
  });

  it('blocks signup when password and confirm password do not match', async () => {
    const user = userEvent.setup();

    renderWithProviders(<SignupPage />);
    await user.type(screen.getByLabelText(/full name/i), 'Nishit');
    await user.type(screen.getByLabelText(/email address/i), 'nishit@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('displays API errors when signup fails', async () => {
    const user = userEvent.setup();
    registerMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          data: { error: { message: 'An account with this email already exists' } }
        })
    });

    renderWithProviders(<SignupPage />);
    await user.type(screen.getByLabelText(/full name/i), 'Nishit');
    await user.type(screen.getByLabelText(/email address/i), 'dup@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists'
    );
  });
});
