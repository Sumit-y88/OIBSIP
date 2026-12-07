import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { adminEndpoints } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/ui/BrandMark';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      const data = await adminEndpoints.login(values);
      loginAdmin(data.token, data.user);
      toast.success('Admin signed in');
      navigate('/admin/orders');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-charcoal-950 px-4">
      <div className="w-full max-w-md border border-cream-200/15 bg-cream-50 p-8 space-y-6">
        <div className="border-b border-charcoal-900/15 pb-5 space-y-3">
          <BrandMark to="/" theme="light" />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-tomato-600">
              Kitchen Operations · Staff Only
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-charcoal-900">
              Admin Sign In
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              {...register('email')}
              className="w-full border border-charcoal-900/20 bg-white px-3.5 py-2.5 text-sm focus:border-tomato-600 focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-tomato-600">{errors.email.message}</p>}
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              {...register('password')}
              className="w-full border border-charcoal-900/20 bg-white px-3.5 py-2.5 text-sm focus:border-tomato-600 focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-tomato-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-charcoal-950 py-3 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-600 transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
