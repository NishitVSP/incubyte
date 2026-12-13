import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useRegisterMutation } from '../../api/authApi';
import { getApiErrorMessage } from '../../lib/format';
import { setCredentials } from '../../store/authSlice';
import { useAppDispatch } from '../../store/hooks';
import { AuthLayout } from './AuthLayout';

export function SignupPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [register, { isLoading }] = useRegisterMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    try {
      const response = await register({
        name: name.trim(),
        email: email.trim(),
        password
      }).unwrap();
      dispatch(setCredentials(response));
      navigate('/events');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to create account.'));
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Register to reserve tickets and manage your bookings."
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack spacing={2.5}>
          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          <TextField
            label="Full name"
            size="small"
            fullWidth
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />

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
            helperText="Minimum 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />

          <TextField
            label="Confirm password"
            type="password"
            size="small"
            fullWidth
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />

          <Button type="submit" variant="contained" fullWidth disabled={isLoading}>
            {isLoading ? 'Creating account...' : 'Create account'}
          </Button>

          <Typography variant="body2" color="text.secondary" className="pt-1 text-center">
            Already registered?{' '}
            <RouterLink
              to="/login"
              className="font-medium text-[var(--accent-primary)] underline-offset-2 hover:underline"
            >
              Sign in
            </RouterLink>
          </Typography>
        </Stack>
      </form>
    </AuthLayout>
  );
}
