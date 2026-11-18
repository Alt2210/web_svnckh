import { useEffect, useState } from 'react';
import { emailCooldownUntil } from '../services/auth.service';
import { EMAIL_COOLDOWN_EVENT } from '../lib/auth-email-gate';

export function useEmailCooldown() {
  const remaining = () => Math.max(0, Math.ceil((emailCooldownUntil() - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(remaining);
  useEffect(() => {
    const update = () => setSeconds(remaining());
    const interval = window.setInterval(update, 1000);
    window.addEventListener(EMAIL_COOLDOWN_EVENT, update);
    window.addEventListener('storage', update);
    return () => { window.clearInterval(interval); window.removeEventListener(EMAIL_COOLDOWN_EVENT, update); window.removeEventListener('storage', update); };
  }, []);
  return seconds;
}
