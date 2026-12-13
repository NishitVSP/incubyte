import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useLoginMutation } from '../../api/authApi';
import { getApiErrorMessage } from '../../lib/format';
import { setCredentials } from '../../store/authSlice';
import { useAppDispatch } from '../../store/hooks';
import { AuthLayout } from './AuthLayout';

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const response = await login({ email: email.trim(), password }).unwrap();
      dispatch(setCredentials(response));
      navigate('/events');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to sign in with those credentials.'));
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Enter your account credentials to browse and book events."
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack spacing={2.5}>
          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          <TextField
            label="Email address"
            type="email"
            size="small"
            fullWidth
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />

          <TextField
            label="Password"
            type="password"
            size="small"
            fullWidth
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          <Button type="submit" variant="contained" fullWidth disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign in'}
          </Button>

          <Typography variant="body2" color="text.secondary" className="pt-1 text-center">
            New to EventDesk?{' '}
            <RouterLink
              to="/signup"
              className="font-medium text-[var(--accent-primary)] underline-offset-2 hover:underline"
            >
              Create an account
            </RouterLink>
          </Typography>
        </Stack>
      </form>
    </AuthLayout>
  );
}
