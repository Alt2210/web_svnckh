import { isRateLimitError } from './errors.ts';

export const EMAIL_COOLDOWN_EVENT = 'svnckh:email-cooldown';
const COOLDOWN_MS = 60_000;
interface Runtime {
  now: () => number;
  read: () => number;
  write: (until: number) => void;
  notify: () => void;
}
export class EmailRequestGate {
  private pending = false;
  private until = 0;
  private runtime: Runtime;
  constructor(runtime: Runtime) { this.runtime = runtime; }
  getUntil(): number {
    const now = this.runtime.now();
    let stored = 0;
    try { stored = this.runtime.read(); } catch { /* Private browsing may disable storage. */ }
    if (Number.isFinite(stored) && stored > now && stored <= now + COOLDOWN_MS) this.until = Math.max(this.until, stored);
    return this.until > now ? this.until : 0;
  }
  private pause() {
    this.until = this.runtime.now() + COOLDOWN_MS;
    try { this.runtime.write(this.until); } catch { /* Keep the in-memory guard. */ }
    this.runtime.notify();
  }
  async run<T>(request: () => Promise<T>): Promise<T> {
    if (this.pending) throw Object.assign(new Error('Email request pending'), { code: 'auth_email_request_pending' });
    if (this.getUntil()) throw Object.assign(new Error('Email request cooling down'), { code: 'client_email_cooldown' });
    this.pending = true;
    try { const value = await request(); this.pause(); return value; }
    catch (error) { if (isRateLimitError(error)) this.pause(); throw error; }
    finally { this.pending = false; }
  }
}
