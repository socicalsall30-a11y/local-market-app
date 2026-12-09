// Strong-password rules shared by Sign Up and Forgot Password.
export interface PasswordChecks {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  special: boolean;
}

export function checkPassword(p: string): PasswordChecks {
  return {
    length: p.length >= 8,
    upper: /[A-Z]/.test(p),
    lower: /[a-z]/.test(p),
    number: /[0-9]/.test(p),
    special: /[^A-Za-z0-9]/.test(p),
  };
}

export function isStrongPassword(p: string): boolean {
  return Object.values(checkPassword(p)).every(Boolean);
}

// 0 (empty) … 4 (strong)
export function passwordScore(p: string): number {
  if (!p) return 0;
  const c = checkPassword(p);
  const met = Object.values(c).filter(Boolean).length;
  if (met <= 2) return 1;
  if (met === 3) return 2;
  if (met === 4) return 3;
  return p.length >= 12 ? 4 : 3;
}
