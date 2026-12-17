import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Sparkles, Eye, EyeOff } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { InputField } from '@/components/ui/Primitives';
import { LocationFields } from '@/components/forms/LocationFields';
import { Combobox } from '@/components/forms/Combobox';
import { COLLEGE_OPTIONS } from '@/lib/academicOptions';
import { api, extractErrorMessage } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { clearLastRoute, resolvePostAuthRoute } from '@/lib/session';
import { validateLocation } from '@/lib/indiaLocations';

type AuthMode = 'login' | 'register';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityApi {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (res: GoogleCredentialResponse) => void }) => void;
      renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityApi;
  }
}

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;
  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleScriptPromise = null;
      script.remove();
      reject(new Error('Could not load Google sign-in.'));
    };
    document.head.appendChild(script);
  });
  return googleScriptPromise;
}

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // The register form only asks for the starting details; the rest is saved in onboarding.
  const [college, setCollege] = useState('');
  const [state, setState] = useState('Karnataka');
  const [city, setCity] = useState('Bengaluru');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleSetupState, setGoogleSetupState] = useState<'loading' | 'ready' | 'disabled' | 'error'>('loading');
  const [googleRetryKey, setGoogleRetryKey] = useState(0);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const setAuth = useAppStore((s) => s.setAuth);
  const navigate = useNavigate();

  // Render may be waking from sleep when this page opens. Retry the small
  // config request instead of silently hiding Google sign-in on first load.
  useEffect(() => {
    let active = true;
    let retryTimer: number | undefined;
    let attempts = 0;

    const loadConfig = async () => {
      try {
        const { data } = await api.get('/auth/config');
        if (!active) return;
        if (data?.googleEnabled && data?.googleClientId) {
          setGoogleClientId(String(data.googleClientId));
          setGoogleSetupState('loading');
        } else {
          setGoogleSetupState('disabled');
        }
      } catch {
        if (!active) return;
        attempts += 1;
        if (attempts < 3) {
          retryTimer = window.setTimeout(loadConfig, attempts * 2000);
        } else {
          setGoogleSetupState('error');
        }
      }
    };

    setGoogleSetupState('loading');
    loadConfig();
    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [googleRetryKey]);

  const handleGoogleCredential = useCallback(async (response: GoogleCredentialResponse) => {
    if (!response?.credential) {
      setErrorMsg('Google did not return a sign-in token. Please try again.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.post('/auth/google', { credential: response.credential });
      setAuth(data.token, data.user);
      navigate(resolvePostAuthRoute(data.user));
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [navigate, setAuth]);

  // Render the real Google Identity Services button only when a client ID is configured.
  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let cancelled = false;
    let renderCheckTimer: number | undefined;
    const container = googleBtnRef.current;
    container.replaceChildren();
    setGoogleSetupState('loading');

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleCredential,
        });
        window.google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          width: 320,
          text: 'continue_with',
          shape: 'pill',
        });
        setGoogleSetupState('ready');
        // A blocked script/origin must never leave an unexplained blank space.
        renderCheckTimer = window.setTimeout(() => {
          if (!cancelled && container.childElementCount === 0) setGoogleSetupState('error');
        }, 1200);
      })
      .catch(() => {
        if (!cancelled) setGoogleSetupState('error');
      });
    return () => {
      cancelled = true;
      if (renderCheckTimer) window.clearTimeout(renderCheckTimer);
    };
  }, [googleClientId, googleRetryKey, handleGoogleCredential]);

  const retryGoogleSignIn = () => {
    googleScriptPromise = null;
    setGoogleClientId('');
    setGoogleSetupState('loading');
    setGoogleRetryKey((value) => value + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (mode === 'login') {
        const { data } = await api.post('/auth/login', { email: cleanEmail, password });
        setAuth(data.token, data.user);
        // Returning accounts resume their last page; new / incomplete ones go to setup.
        navigate(resolvePostAuthRoute(data.user));
      } else {
        // The state and city must describe the same place before an account is created.
        const locationIssue = validateLocation(state, city);
        if (locationIssue) {
          setErrorMsg(locationIssue);
          return;
        }
        const { data } = await api.post('/auth/register', {
          name: name.trim(),
          email: cleanEmail,
          password,
          college: college.trim(),
          state: state.trim(),
          city: city.trim(),
        });
        // A brand-new account must never inherit a previous saved page.
        clearLastRoute(data.user?._id);
        setAuth(data.token, data.user);
        navigate('/onboarding');
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF5EA8] to-[#FFCB3D]">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-2xl font-bold">TalentTrail India</span>
          </Link>
          <p className="text-sm text-slate-400">
            {mode === 'login' ? 'Log in to your account' : 'Create your free account'}
          </p>
        </div>

        <GlassCard className="p-6 sm:p-8">
          <h1 className="font-display text-xl font-bold mb-5">
            {mode === 'login' ? 'Login' : 'Register'}
          </h1>

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 light:bg-red-50 px-3.5 py-2.5 text-xs text-[#B4223A] light:text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <InputField label="Full Name" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} required />
                <Combobox
                  label="College / University"
                  placeholder="Search or type your college"
                  value={college}
                  onChange={setCollege}
                  options={COLLEGE_OPTIONS}
                />
                <LocationFields
                  variant="compact"
                  stateValue={state}
                  cityValue={city}
                  onChange={({ state: nextState, city: nextCity }) => {
                    setState(nextState);
                    setCity(nextCity);
                  }}
                />
              </>
            )}

            <InputField
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300 light:text-slate-700">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="field-control w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#4B2BD6] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <MagneticButton type="submit" disabled={loading} className="w-full">
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}
            </MagneticButton>
          </form>

          {/* Small switch text under the login/register button */}
          <p className="mt-4 text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                New to TalentTrail?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#6C47FF] underline underline-offset-2 hover:text-[#FF5EA8] cursor-pointer"
                >
                  Register here
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#6C47FF] underline underline-offset-2 hover:text-[#FF5EA8] cursor-pointer"
                >
                  Login here
                </button>
              </>
            )}
          </p>

          {googleClientId || googleSetupState === 'loading' || googleSetupState === 'error' ? (
            <>
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10 light:bg-slate-200" />
                <span className="text-[11px] uppercase tracking-wider text-slate-500">or</span>
                <div className="h-px flex-1 bg-white/10 light:bg-slate-200" />
              </div>
              <div className="min-h-[44px]" aria-live="polite">
                <div ref={googleBtnRef} className="flex justify-center" />
                {googleSetupState === 'loading' && (
                  <p className="pt-2 text-center text-xs text-slate-500">Preparing Google sign-in...</p>
                )}
                {googleSetupState === 'error' && (
                  <div className="pt-2 text-center text-xs text-slate-500">
                    <p>Google sign-in could not load yet.</p>
                    <button
                      type="button"
                      onClick={retryGoogleSignIn}
                      className="mt-1 font-semibold text-[#4B2BD6] underline underline-offset-2 hover:text-[#FF5EA8]"
                    >
                      Retry Google sign-in
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : googleSetupState === 'disabled' ? (
            <p className="mt-5 border-t border-dashed border-white/10 light:border-slate-200 pt-3 text-center text-[11px] leading-relaxed text-slate-500">
              Google sign-in is not enabled on this server.
            </p>
          ) : null}
        </GlassCard>
      </div>
    </div>
  );
};
