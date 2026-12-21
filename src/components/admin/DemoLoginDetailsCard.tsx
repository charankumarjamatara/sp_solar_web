import React, { useState } from 'react';
import { Copy, Check, Eye, EyeOff, Edit2, KeyRound } from 'lucide-react';
import type { DemoLoginDetails } from '../../types';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

interface DemoLoginDetailsCardProps {
  loginDetails?: DemoLoginDetails;
  entityLabel: 'customer' | 'technician' | 'salesperson';
  onSave: (details: DemoLoginDetails | undefined) => void;
}

export const DemoLoginDetailsCard: React.FC<DemoLoginDetailsCardProps> = ({
  loginDetails,
  entityLabel,
  onSave,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState(loginDetails?.username || '');
  const [password, setPassword] = useState(loginDetails?.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<'username' | 'password' | null>(null);
  const [error, setError] = useState('');

  const hasCredentials = Boolean(loginDetails?.username || loginDetails?.password);

  const handleOpenEdit = () => {
    setUsername(loginDetails?.username || '');
    setPassword(loginDetails?.password || '');
    setError('');
    setIsEditing(true);
  };

  const handleCopy = async (field: 'username' | 'password', value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard fallback ignored when unavailable
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    const p = password.trim();

    if (!u && !p) {
      onSave(undefined);
      setIsEditing(false);
      setError('');
      return;
    }

    if (!u || !p) {
      setError('Enter both a username and a password, or clear both to remove.');
      return;
    }

    onSave({ username: u, password: p });
    setIsEditing(false);
    setError('');
  };

  return (
    <div className="bg-white rounded-xl p-4 border border-[#E4E7EC] space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-[#001735]">
          <KeyRound className="w-3.5 h-3.5 text-[#DDA746]" />
          <span>Login Details</span>
          <span className="text-[10px] font-medium text-[#667085] bg-[#F5F6F8] border border-[#EAECF0] px-2 py-0.5 rounded-full">
            Demo Only
          </span>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C48E28] hover:text-[#001735] cursor-pointer"
          >
            <Edit2 className="w-3 h-3" />
            {hasCredentials ? 'Edit' : 'Add'}
          </button>
        )}
      </div>

      {!isEditing ? (
        hasCredentials ? (
          <div className="space-y-2.5">
            <div className="p-2.5 rounded-lg bg-[#F5F6F8] border border-[#EAECF0] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] text-[#667085] block">Username</span>
                <span className="font-mono font-semibold text-[#001735] truncate block">
                  {loginDetails?.username || '—'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('username', loginDetails?.username || '')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#EAECF0] text-[11px] font-medium text-[#001735] hover:bg-[#F8F9FB] cursor-pointer shrink-0"
                aria-label="Copy username"
              >
                {copiedField === 'username' ? (
                  <>
                    <Check className="w-3 h-3 text-[#15803D]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#667085]" /> Copy
                  </>
                )}
              </button>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F5F6F8] border border-[#EAECF0] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] text-[#667085] block">
                  Password (Frontend Prototype Only)
                </span>
                <span className="font-mono font-semibold text-[#001735] truncate block">
                  {showPassword
                    ? loginDetails?.password || '—'
                    : '•'.repeat(Math.min(loginDetails?.password?.length || 8, 12))}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="p-1.5 rounded-md bg-white border border-[#EAECF0] text-[#667085] hover:text-[#001735] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('password', loginDetails?.password || '')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#EAECF0] text-[11px] font-medium text-[#001735] hover:bg-[#F8F9FB] cursor-pointer"
                  aria-label="Copy password"
                >
                  {copiedField === 'password' ? (
                    <>
                      <Check className="w-3 h-3 text-[#15803D]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-[#667085]" /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg border border-dashed border-[#EAECF0] bg-[#F5F6F8] text-center text-[#667085]">
            No login details assigned for this {entityLabel}.
          </div>
        )
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-[#172033] mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              placeholder={`e.g. ${entityLabel}.demo`}
              className={cn(
                'w-full px-3 py-1.5 text-xs bg-white border rounded-lg text-[#001735] focus:outline-none focus:ring-1 focus:ring-[#DDA746]',
                error ? 'border-[#F04438]' : 'border-[#EAECF0]'
              )}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#172033] mb-1">
              Password (Demo Only)
            </label>
            <input
              type="text"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter demo password"
              className={cn(
                'w-full px-3 py-1.5 text-xs bg-white border rounded-lg text-[#001735] focus:outline-none focus:ring-1 focus:ring-[#DDA746]',
                error ? 'border-[#F04438]' : 'border-[#EAECF0]'
              )}
            />
          </div>
          {error && <p className="text-[11px] text-[#F04438] font-medium">{error}</p>}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsEditing(false);
                setError('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Demo Login
            </Button>
          </div>
        </form>
      )}

      <p className="text-[10px] text-[#667085] leading-relaxed">
        Prototype only: Stored in browser session storage and not synced with the mobile app. Updating this does not change any real user password.
      </p>
    </div>
  );
};
