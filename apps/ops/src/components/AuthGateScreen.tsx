import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { AuthSessionDto, AuthStatusDto, DemoAccountDto } from '@craft/contract';
import { CraftHexLogo } from '@craft/ui';
import { apiClient } from '../lib/apiClient';

interface AuthGateScreenProps {
  status: AuthStatusDto;
  onAuthenticated: (session: AuthSessionDto) => void;
}

type OnboardingStep = 1 | 2 | 3;

const COMPANY_OPTIONS = [
  { id: 'rocksoul-dx', label: 'RockSoul DX Co.', subtitle: 'Primary Operating HQ' },
  { id: 'novalabs', label: 'NovaLabs AI', subtitle: 'Research & AI Division' },
  { id: 'hyperion-ops', label: 'Hyperion Robotics', subtitle: 'Industrial Fleet Core' },
];

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  status,
  onAuthenticated,
}) => {
  const needsOnboarding = status.requiresSetup || !status.hasConfiguredUsers;
  const isDemo = status.demoMode;
  const demoAccounts: DemoAccountDto[] = status.demoAccounts ?? [];

  const [wizardStep, setWizardStep] = useState<OnboardingStep>(1);
  const [showDemoInSetup, setShowDemoInSetup] = useState(false);

  const [login, setLogin] = useState(needsOnboarding ? 'admin@rocksoul.io' : '');
  const [name, setName] = useState('Executive Admin');
  const [companyId, setCompanyId] = useState('rocksoul-dx');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingLogin, setDemoLoadingLogin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasMinLength = password.length >= 8;
  const hasMixedChars = /[a-zA-Z]/.test(password) && /[\d\W_]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const selectedCompanyLabel =
    COMPANY_OPTIONS.find((c) => c.id === companyId)?.label ?? companyId;

  const handleNextStep = () => {
    setError(null);
    if (wizardStep === 1) {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (login.trim().length < 3 || !/^[a-zA-Z0-9._@+-]+$/.test(login.trim())) {
        setError('Please enter a valid administrator email or login identifier.');
        return;
      }
      setWizardStep(2);
      return;
    }

    if (wizardStep === 2) {
      if (!hasMinLength) {
        setError('Admin passcode must be at least 8 characters long.');
        return;
      }
      if (!passwordsMatch) {
        setError('Admin passcode confirmation does not match.');
        return;
      }
      setWizardStep(3);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wizardStep < 3) {
      handleNextStep();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const session = await apiClient.claimInitialAdmin({
        login: login.trim(),
        name: name.trim(),
        password,
        companyId,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize super-user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const session = await apiClient.login({
        login: login.trim(),
        password,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoEnter = async (accountLogin: string) => {
    setDemoLoadingLogin(accountLogin);
    setError(null);
    try {
      const session = await apiClient.demoLogin({ login: accountLogin });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setDemoLoadingLogin(null);
    }
  };

  const renderDemoSelector = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#D4FF00]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Quick Demo Access</span>
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          No password required · CRAFT_IS_DEMO=true
        </span>
      </div>
      <p className="text-xs text-slate-300 leading-relaxed">
        Select a seeded role to enter immediately and test multi-company permissions (
        <span className="font-mono text-slate-200">res.groups</span> and{' '}
        <span className="font-mono text-slate-200">ir.rule</span>). Set{' '}
        <span className="font-mono text-cyan-300">CRAFT_IS_DEMO=false</span> for strict
        password-only access.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {demoAccounts.map((acc) => {
          const isAdminRole = acc.groupXmlIds.includes('group_admin');
          const busy = demoLoadingLogin === acc.login;
          return (
            <button
              key={acc.id}
              type="button"
              disabled={demoLoadingLogin !== null || submitting}
              onClick={() => void handleDemoEnter(acc.login)}
              className={`text-left px-3.5 py-3 rounded border transition-colors flex items-center justify-between gap-2 disabled:opacity-50 ${
                isAdminRole
                  ? 'border-[#D4FF00]/60 bg-[#D4FF00]/10 hover:bg-[#D4FF00]/20 text-white'
                  : 'border-slate-700/80 bg-[#111626] hover:border-cyan-400/50 text-slate-200'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                  <UserCheck
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isAdminRole ? 'text-[#D4FF00]' : 'text-cyan-400'
                    }`}
                  />
                  <span className="truncate">{acc.name}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {acc.roleLabel}
                </div>
                <div className="font-mono text-[10.5px] text-cyan-300/80 truncate">
                  {acc.login}
                </div>
              </div>
              <ArrowRight
                className={`w-3.5 h-3.5 shrink-0 ${
                  busy ? 'text-[#D4FF00]' : 'text-slate-400'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 cyber-grid-bg flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl rounded-lg border border-slate-800/95 bg-[#0D1019] p-6 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <CraftHexLogo size={38} glow />
            <div className="min-w-0">
              <h1 className="font-[var(--font-display)] font-bold text-lg tracking-[0.1em] text-white truncate">
                CRAFT Company OS
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {needsOnboarding && !showDemoInSetup
                  ? 'First-Run Onboarding · Super-User & Passcode Setup'
                  : 'Multi-Company Operations Sign In'}
              </p>
            </div>
          </div>
          {isDemo && (
            <span className="font-mono text-[11px] text-[#D4FF00] whitespace-nowrap shrink-0">
              Demo Mode Active
            </span>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded bg-rose-500/12 border border-rose-500/45 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        {needsOnboarding && !showDemoInSetup ? (
          /* First-Run Onboarding Wizard (Zero configured users in DB) */
          <div className="space-y-5">
            <div className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#D4FF00] shrink-0 mt-0.5" />
              <p>
                No administrator credentials are configured in the database yet. Complete
                this 3-step wizard to create your super-user profile and admin passcode.
              </p>
            </div>

            {/* Interactive Stepper */}
            <div
              role="tablist"
              aria-label="Onboarding setup steps"
              className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#080B12] border border-slate-800"
            >
              {(
                [
                  { step: 1 as OnboardingStep, label: '1. Super-User' },
                  { step: 2 as OnboardingStep, label: '2. Passcode' },
                  { step: 3 as OnboardingStep, label: '3. Initialize' },
                ] as const
              ).map((item) => {
                const isActive = wizardStep === item.step;
                const isCompleted = wizardStep > item.step;
                const canClick =
                  item.step < wizardStep ||
                  (item.step === 2 && name.trim().length >= 2 && login.trim().length >= 3) ||
                  (item.step === 3 &&
                    name.trim().length >= 2 &&
                    login.trim().length >= 3 &&
                    hasMinLength &&
                    passwordsMatch);
                return (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    disabled={!canClick && !isActive}
                    onClick={() => {
                      setError(null);
                      setWizardStep(item.step);
                    }}
                    className={`px-2.5 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                      isActive
                        ? 'bg-[#D4FF00] text-[#07090E] font-semibold'
                        : isCompleted
                        ? 'text-cyan-300 hover:bg-slate-800/70'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {isCompleted && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleOnboardingSubmit} className="space-y-4">
              {wizardStep === 1 && (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="wizard-name"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Super-User Full Name
                    </label>
                    <input
                      id="wizard-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Executive Admin"
                      className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-login"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Administrator Email / Login
                    </label>
                    <input
                      id="wizard-login"
                      type="text"
                      required
                      autoComplete="username"
                      value={login}
                      onChange={(e) => setLogin(e.target.value)}
                      placeholder="admin@rocksoul.io"
                      className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-company"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Primary Workspace Company
                    </label>
                    <select
                      id="wizard-company"
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      {COMPANY_OPTIONS.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.label} — {org.subtitle}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="wizard-password"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Admin Passcode (min 8 characters)
                    </label>
                    <div className="relative">
                      <input
                        id="wizard-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong admin passcode"
                        className="w-full pl-3 pr-10 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-confirm-password"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Confirm Admin Passcode
                    </label>
                    <input
                      id="wizard-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter admin passcode"
                      className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="pt-1 space-y-1.5 text-xs">
                    <div
                      className={`flex items-center gap-2 ${
                        hasMinLength ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>At least 8 characters</span>
                    </div>
                    <div
                      className={`flex items-center gap-2 ${
                        hasMixedChars ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Combines letters with numbers or symbols (recommended)</span>
                    </div>
                    <div
                      className={`flex items-center gap-2 ${
                        passwordsMatch ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Passcode confirmation matches</span>
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="divide-y divide-slate-800 border-y border-slate-800 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">Super-User Name</span>
                    <span className="font-medium text-white">{name.trim()}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">Login Email</span>
                    <span className="font-mono text-cyan-300">{login.trim().toLowerCase()}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">Primary Company</span>
                    <span className="text-slate-100">{selectedCompanyLabel}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">Security Role</span>
                    <span className="font-mono text-[#D4FF00]">
                      Executive Administrator · group_admin
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">Admin Passcode</span>
                    <span className="text-emerald-300">
                      Configured ({password.length} chars · scrypt hash)
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setError(null);
                      setWizardStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                    className="px-4 py-2.5 rounded border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Step 1 of 3</span>
                )}

                {wizardStep < 3 ? (
                  <button
                    type="submit"
                    className="px-5 py-2.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>
                      {wizardStep === 1 ? 'Continue to Passcode' : 'Continue to Review'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-50 text-[#07090E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>
                      {submitting
                        ? 'Initializing Super-User...'
                        : 'Initialize Super-User & Enter'}
                    </span>
                  </button>
                )}
              </div>
            </form>

            {isDemo && demoAccounts.length > 0 && (
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-400">Want to preview first without claiming?</span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowDemoInSetup(true);
                  }}
                  className="text-cyan-300 hover:text-[#D4FF00] font-medium whitespace-nowrap"
                >
                  Open Quick Demo Access
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Standard Sign In + Optional Demo Access */
          <div className="space-y-5">
            {isDemo && demoAccounts.length > 0 && (
              <div className="pb-5 border-b border-slate-800 space-y-4">
                {renderDemoSelector()}
                {needsOnboarding && (
                  <div className="flex items-center justify-between gap-3 text-xs pt-1">
                    <span className="text-slate-400">
                      Ready to configure your own admin password?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setShowDemoInSetup(false);
                      }}
                      className="text-[#D4FF00] hover:underline font-medium whitespace-nowrap"
                    >
                      Resume Onboarding Wizard
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
              <Lock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <p>
                Sign in with your configured CRAFT OS account credentials or{' '}
                <span className="font-mono text-slate-200">CRAFT_ADMIN_PASSCODE</span>.
                Session tokens remain in browser memory.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="auth-login"
                  className="block text-xs font-medium text-slate-200 mb-1.5"
                >
                  Account Email / Login
                </label>
                <input
                  id="auth-login"
                  type="text"
                  required
                  autoComplete="username"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="admin@rocksoul.io"
                  className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-slate-200 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || demoLoadingLogin !== null}
                className="w-full py-2.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-50 text-[#07090E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{submitting ? 'Authenticating...' : 'Sign In to CRAFT OS'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
