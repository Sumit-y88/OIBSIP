import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import AuthShell from '../../components/ui/AuthShell';
import { authApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { loginUser } = useAuth();
  const navigate = useNavigate();
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    setUnverifiedEmail('');
    try {
      const data = await authApi.login(values);
      loginUser(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      const code = err.response?.data?.code;
      const msg = err.response?.data?.message || 'Login failed';
      if (code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(values.email);
      }
      toast.error(msg);
    }
  };

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setResending(true);
    try {
      await authApi.resendVerification({ email: unverifiedEmail });
      toast.success('Verification email sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend email');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Order hot, fresh pizzas delivered to your door">
      {unverifiedEmail && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Your email is not verified yet.</p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="mt-1.5 font-semibold text-tomato-600 underline disabled:opacity-60"
          >
            {resending ? 'Sending...' : 'Resend verification email'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-charcoal-900 mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            {...register('email')}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-tomato-500 focus:outline-none focus:ring-2 focus:ring-tomato-500/30"
          />
          {errors.email && <p className="mt-1 text-xs text-tomato-600">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="password" className="block text-sm font-medium text-charcoal-900">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-tomato-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            {...register('password')}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-tomato-500 focus:outline-none focus:ring-2 focus:ring-tomato-500/30"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-tomato-600">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white hover:bg-tomato-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-stone-600">
        New to SliceRush?{' '}
        <Link to="/register" className="font-semibold text-tomato-600 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
