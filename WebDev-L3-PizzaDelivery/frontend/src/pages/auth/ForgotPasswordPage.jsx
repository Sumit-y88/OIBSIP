import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import AuthShell from '../../components/ui/AuthShell';
import { authApi } from '../../api/endpoints';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
});

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await authApi.forgotPassword(values);
      setSubmitted(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="We'll email you a single-use reset link">
      {submitted ? (
        <div className="text-center space-y-4">
          <p className="text-sm text-stone-700">
            If an account with that email exists, a password reset link has been sent.
          </p>
          <Link
            to="/login"
            className="block w-full rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white hover:bg-tomato-700"
          >
            Back to Login
          </Link>
        </div>
      ) : (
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white hover:bg-tomato-700 disabled:opacity-60"
          >
            {isSubmitting ? 'Sending link...' : 'Send Reset Link'}
          </button>

          <p className="text-center text-sm text-stone-600">
            <Link to="/login" className="text-tomato-600 hover:underline">
              Back to Login
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
