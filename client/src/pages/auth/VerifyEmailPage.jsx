import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../../components/ui/AuthShell';
import { authApi } from '../../api/endpoints';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const email = params.get('email') || '';

  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('Verifying your email...');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token || !email) {
      setStatus('error');
      setMessage('Missing verification token or email.');
      return;
    }

    let cancelled = false;
    authApi
      .verifyEmail({ email, token })
      .then((res) => {
        if (!cancelled) {
          setStatus('success');
          setMessage(res.message || 'Email verified successfully.');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error');
          setMessage(err.response?.data?.message || 'Verification link is invalid or expired.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [email, token]);

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    try {
      await authApi.resendVerification({ email });
      toast.success('A new verification link has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend verification email');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell title="Email Verification">
      <div className="text-center space-y-4">
        <p
          className={`text-sm font-medium ${
            status === 'error'
              ? 'text-tomato-600'
              : status === 'success'
                ? 'text-emerald-700'
                : 'text-stone-600'
          }`}
        >
          {message}
        </p>

        {status === 'error' && email && (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full rounded-xl border border-tomato-600 py-2.5 text-sm font-semibold text-tomato-600 hover:bg-tomato-50 disabled:opacity-60"
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>
        )}

        <Link
          to="/login"
          className="block w-full rounded-xl bg-tomato-600 py-2.5 text-sm font-semibold text-white hover:bg-tomato-700"
        >
          Go to Login
        </Link>
      </div>
    </AuthShell>
  );
}
