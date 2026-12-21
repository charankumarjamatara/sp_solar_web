import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/useAuth';
import { ROLE_CONFIGS } from '../../theme/tokens';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (isAuthenticated && role === 'admin') {
    return <Navigate to={ROLE_CONFIGS.admin.baseRoute} replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    setTimeout(() => {
      const result = login({
        identifier,
        password,
        rememberMe,
      });

      setIsLoading(false);

      if (result.success) {
        navigate(ROLE_CONFIGS.admin.baseRoute, { replace: true });
      } else {
        setErrorMessage(
          result.error || 'Wrong email, username, or password. Please try again.'
        );
      }
    }, 300);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F8] flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Subtle low-contrast ambient depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#001735]/[0.04] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#F2C66D]/[0.12] blur-3xl"
      />

      {/* Centered Login Card */}
      <div className="relative z-10 w-full max-w-[464px] bg-white rounded-2xl border border-[#E4E7EC] shadow-[0_12px_36px_rgba(0,23,53,0.06)] overflow-hidden">
        {/* Thin gold brand accent along top edge */}
        <div aria-hidden="true" className="h-1 w-full bg-[#F2C66D]" />

        <div className="px-6 py-7 sm:px-9 sm:py-9 space-y-6">
          {/* Brand Header */}
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-[#001735] flex items-center justify-center overflow-hidden shrink-0 ring-2 ring-[#F2C66D]/35">
                <img
                  src="/sp_solar_logo.png"
                  alt="SP Solar Solutions"
                  className="w-full h-full object-cover scale-110"
                />
              </div>
              <div className="min-w-0">
                <div className="text-[17px] font-bold text-[#001735] tracking-tight leading-tight">
                  SP Solar Solutions
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667085] mt-1">
                  Admin Portal
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4E7EC]/70">
              <h1 className="text-2xl font-bold text-[#001735] tracking-tight leading-snug">
                Welcome Back
              </h1>
              <p className="text-sm text-[#667085] mt-1">
                Sign in to manage SP Solar operations.
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] flex items-start gap-2.5 text-xs text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 text-[#D92D20] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email or Username"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Enter email or username"
              autoComplete="username"
              className="h-11 rounded-xl border-[#E4E7EC] bg-white text-[#172033] placeholder:text-[#98A2B3] focus:border-[#001735] focus:ring-[#001735]/15"
              required
            />

            <Input
              label="Password"
              type="password"
              showPasswordToggle
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Enter password"
              autoComplete="current-password"
              className="h-11 rounded-xl border-[#E4E7EC] bg-white text-[#172033] placeholder:text-[#98A2B3] focus:border-[#001735] focus:ring-[#001735]/15"
              required
            />

            <div className="pt-0.5">
              <label className="inline-flex items-center gap-2.5 text-[13px] text-[#172033] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E4E7EC] accent-[#001735] cursor-pointer"
                />
                <span>Remember me</span>
              </label>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full h-11 justify-center rounded-xl bg-[#F2C66D] hover:bg-[#E7B655] active:scale-[0.99] text-[#001735] font-semibold transition-all"
                isLoading={isLoading}
              >
                Sign In
              </Button>
            </div>
          </form>

          {/* Subtle Authorized Access Footer */}
          <div className="pt-4 border-t border-[#E4E7EC]/70 flex items-center justify-center gap-1.5 text-xs text-[#667085]">
            <Lock className="w-3.5 h-3.5 text-[#667085]" />
            <span>Authorized SP Solar administrators only</span>
          </div>
        </div>
      </div>
    </div>
  );
};
