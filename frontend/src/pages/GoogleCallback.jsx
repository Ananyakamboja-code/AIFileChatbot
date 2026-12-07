import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

/**
 * Landing page for the Google OAuth redirect.
 * The backend redirects here with ?token=... after a successful sign-in.
 */
export default function GoogleCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { completeGoogleLogin } = useAuth();
  const toast = useToast();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const token = params.get('token');
    if (!token) {
      toast.error('Google sign-in failed.');
      navigate('/login', { replace: true });
      return;
    }
    (async () => {
      try {
        await completeGoogleLogin(token);
        toast.success('Signed in with Google');
        navigate('/dashboard', { replace: true });
      } catch {
        toast.error('Google sign-in failed.');
        navigate('/login', { replace: true });
      }
    })();
  }, [params, completeGoogleLogin, navigate, toast]);

  return (
    <div className="fullscreen-center">
      <LoadingSpinner size={40} label="Completing sign-in..." />
    </div>
  );
}
