import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import AuthShell from '../../components/ui/AuthShell';
import { authApi } from '../../api/endpoints';

const schema = z
  .object({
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

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const email = params.get('email') || '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await authApi.resetPassword({ email, token, password: values.password });
      toast.success('Password reset! You can now log in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired reset link');
    }
  };

  if (!token || !email) {
    return (
      <AuthShell title="Reset Password">
        <p className="text-sm text-tomato-600 text-center mb-4">Invalid or missing reset link.</p>
        <Link
          to="/forgot-password"
          className="block w-full text-center rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white"
        >
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set New Password" subtitle={`Resetting password for ${email}`}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-charcoal-900 mb-1">
            New Password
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
          {isSubmitting ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </AuthShell>
  );
}
