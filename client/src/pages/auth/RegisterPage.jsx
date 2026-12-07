import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import AuthShell from '../../components/ui/AuthShell';
import { authApi } from '../../api/endpoints';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email: z.string().trim().email('Enter a valid email'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
      .regex(/[a-z]/, 'Include at least 1 lowercase letter')
      .regex(/[0-9]/, 'Include at least 1 digit'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function RegisterPage() {
  const [registeredEmail, setRegisteredEmail] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await authApi.register({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      setRegisteredEmail(values.email);
      toast.success('Account created! Check your email to verify.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  if (registeredEmail) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle={`We sent a verification link to ${registeredEmail}`}
      >
        <p className="text-sm text-stone-600 text-center mb-6">
          Click the verification link in your email before logging in.
        </p>
        <Link
          to="/login"
          className="block w-full text-center bg-tomato-600 py-3 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-700"
        >
          Go to Login
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create account" subtitle="Join SliceRush to order wood-fired pizzas">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-charcoal-900 mb-1">
            Full Name
          </label>
          <input
            id="name"
            type="text"
            {...register('name')}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-tomato-500 focus:outline-none focus:ring-2 focus:ring-tomato-500/30"
          />
          {errors.name && <p className="mt-1 text-xs text-tomato-600">{errors.name.message}</p>}
        </div>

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
          <label htmlFor="password" className="block text-sm font-medium text-charcoal-900 mb-1">
            Password
          </label>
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

        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-charcoal-900 mb-1"
          >
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            {...register('confirmPassword')}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-tomato-500 focus:outline-none focus:ring-2 focus:ring-tomato-500/30"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-tomato-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white hover:bg-tomato-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-stone-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-tomato-600 hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
