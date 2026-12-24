import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { ShieldAlert, ShieldCheck, Shield } from 'lucide-react';
import { getPasswordStrength } from '@/lib/passwordPolicy';

interface PasswordStrengthProps {
  password: string;
  showRequirements?: boolean;
}

// A política vive em `@/lib/passwordPolicy` (testada). Reexportada aqui para
// não quebrar quem já importava deste caminho.
export { getPasswordStrength, SENHA_MINIMA } from '@/lib/passwordPolicy';
export type { PasswordStrengthResult } from '@/lib/passwordPolicy';

const colors = ['bg-destructive', 'bg-destructive', 'bg-warning', 'bg-primary', 'bg-success'];
const textColors = [
  'text-destructive',
  'text-destructive',
  'text-warning',
  'text-primary',
  'text-success',
];

export function PasswordStrength({ password, showRequirements = true }: PasswordStrengthProps) {
  const result = useMemo(() => getPasswordStrength(password), [password]);
  if (!password) return null;

  const { level, label, isBlocked, blockReason, requirements } = result;

  return (
    <div className="space-y-2 mt-2">
      {/* Strength bar — exposta como medidor para leitores de tela (antes eram
          só divs coloridas, sem nome nem valor acessível). */}
      <div
        className="flex gap-1"
        role="meter"
        aria-label="Força da senha"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={level}
        aria-valuetext={label || undefined}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-all duration-300',
              i <= (level || 1) && level > 0
                ? colors[level]
                : i === 1 && isBlocked
                  ? 'bg-destructive'
                  : 'bg-muted'
            )}
          />
        ))}
      </div>

      {/* Label + icon */}
      <div className="flex items-center gap-1.5">
        {isBlocked ? (
          <ShieldAlert className="h-3.5 w-3.5 text-destructive shrink-0" />
        ) : level >= 3 ? (
          <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" />
        ) : (
          <Shield className="h-3.5 w-3.5 text-warning shrink-0" />
        )}
        <p
          className={cn(
            'text-[11px] font-medium transition-colors',
            isBlocked ? 'text-destructive' : textColors[level]
          )}
        >
          {label}
        </p>
      </div>

      {/* Block reason */}
      {isBlocked && blockReason && (
        <p className="text-[11px] text-destructive/90 bg-destructive/10 rounded-md px-2 py-1.5 border border-destructive/20">
          ⚠️ {blockReason}
        </p>
      )}

      {/* Requirements checklist */}
      {showRequirements && password.length > 0 && (
        <div className="space-y-0.5 pt-1">
          {requirements.map((req, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div
                className={cn(
                  'w-1.5 h-1.5 rounded-full transition-colors',
                  req.met ? 'bg-success' : 'bg-muted-foreground/30'
                )}
              />
              <span
                className={cn(
                  'text-[10px] transition-colors',
                  req.met ? 'text-success' : 'text-muted-foreground'
                )}
              >
                {req.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
