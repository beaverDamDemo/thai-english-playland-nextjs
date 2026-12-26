'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AuthCard, AuthMessage, SubmitButton } from '../register/AuthCard';
import styles from '../register/register.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && result.ok) setSent(true);
      else setError(result.error ?? 'Something went wrong. Please try again. · เกิดข้อผิดพลาด กรุณาลองใหม่');
    } catch {
      setError('Network error, please try again. · เครือข่ายขัดข้อง กรุณาลองใหม่');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard heading={{ en: 'Forgot your password?', th: 'ลืมรหัสผ่านใช่ไหม?' }}>
      {sent ? (
        <div className={styles.form}>
          <AuthMessage
            ok
            text="If an account has this email, a link is on its way. · ถ้ามีบัญชีที่ใช้อีเมลนี้ เราจะส่งลิงก์ไปให้"
          />
          <p className={styles.hint}>
            It can take a few minutes. Look in Spam too. <span className={styles.thai} lang="th">อาจใช้เวลาสักครู่ ลองดูในสแปมด้วย</span>
          </p>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">
              Your email <span className={styles.labelThai} lang="th">อีเมลของคุณ</span>
            </label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon} aria-hidden="true">✉️</span>
              <input
                id="email"
                className={styles.input}
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                aria-describedby="email-hint"
                required
              />
            </div>
            <p id="email-hint" className={styles.hint}>
              We send you a link to choose a new password. <span className={styles.thai} lang="th">เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่</span>
            </p>
          </div>
          {error ? <AuthMessage text={error} /> : null}
          <SubmitButton busy={busy} text={{ en: 'Send the link', th: 'ส่งลิงก์' }} />
        </form>
      )}
      <Link className={styles.textLink} href="/register?mode=login">
        ← Back to log in · <span lang="th">กลับไปเข้าสู่ระบบ</span>
      </Link>
    </AuthCard>
  );
}
