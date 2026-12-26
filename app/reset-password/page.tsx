'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthCard, AuthMessage, SubmitButton } from '../register/AuthCard';
import styles from '../register/register.module.css';

const BAD_LINK = 'This link does not work. Please ask for a new one. · ลิงก์นี้ใช้ไม่ได้ กรุณาขอลิงก์ใหม่';

export default function ResetPasswordPage() {
  const token = useRef('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  // The secret is after "#". Take it out of the address bar, so it is not shared by accident.
  useEffect(() => {
    const secret = window.location.hash.slice(1);
    if (!secret) return;
    token.current = secret;
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token.current) {
      setError(BAD_LINK);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.current, password }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; username?: string; error?: string };
      if (response.ok && result.ok) setUsername(result.username ?? '');
      else setError(result.error ?? 'Something went wrong. Please try again. · เกิดข้อผิดพลาด กรุณาลองใหม่');
    } catch {
      setError('Network error, please try again. · เครือข่ายขัดข้อง กรุณาลองใหม่');
    } finally {
      setBusy(false);
    }
  }

  if (username !== null) {
    return (
      <AuthCard heading={{ en: 'Your new password is ready!', th: 'รหัสผ่านใหม่พร้อมแล้ว!' }}>
        <div className={styles.form}>
          <p className={styles.accountName}>
            Your username · <span lang="th">ชื่อผู้ใช้ของคุณ</span>
            <strong>{username}</strong>
          </p>
          <Link className={styles.submit} href="/register?mode=login">
            Log in
            <span className={styles.submitThai} lang="th">เข้าสู่ระบบ</span>
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard heading={{ en: 'Choose a new password', th: 'ตั้งรหัสผ่านใหม่' }}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="password">
            New password <span className={styles.labelThai} lang="th">รหัสผ่านใหม่</span>
          </label>
          <div className={styles.inputWrap}>
            <span className={styles.inputIcon} aria-hidden="true">🔐</span>
            <input
              id="password"
              className={`${styles.input} ${styles.inputWithToggle}`}
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby="password-hint"
              required
            />
            <button
              type="button"
              className={styles.togglePassword}
              onClick={() => setShow((value) => !value)}
              aria-label={show ? 'Hide password / ซ่อนรหัสผ่าน' : 'Show password / แสดงรหัสผ่าน'}
              aria-pressed={show}
            >
              {show ? '🙈' : '👁️'}
            </button>
          </div>
          <p id="password-hint" className={styles.hint}>
            At least 8 characters. Other devices will be signed out.
            <span className={styles.thai} lang="th">อย่างน้อย 8 ตัวอักษร อุปกรณ์อื่นจะออกจากระบบ</span>
          </p>
        </div>
        {error ? <AuthMessage text={error} /> : null}
        <SubmitButton busy={busy} text={{ en: 'Save new password', th: 'บันทึกรหัสผ่านใหม่' }} />
      </form>
      <Link className={styles.textLink} href="/forgot-password">
        Ask for a new link · <span lang="th">ขอลิงก์ใหม่</span>
      </Link>
    </AuthCard>
  );
}
