'use client';

import { useEffect, useState, type FormEvent } from 'react';
import styles from './settings.module.css';

/** Settings card: the optional email for a forgotten password. Hidden if the site cannot send email. */
export default function EmailCard() {
  const [saved, setSaved] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/email')
      .then((response) => response.json())
      .then((result: { available?: boolean; email?: string | null }) => {
        if (!active || !result.available) return;
        setSaved(result.email ?? null);
        setEmail(result.email ?? '');
        setReady(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/auth/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; email?: string | null; error?: string };
      if (!response.ok || !result.ok) {
        setMessage({ ok: false, text: result.error ?? 'Could not save the email. · บันทึกอีเมลไม่สำเร็จ' });
        return;
      }
      setSaved(result.email ?? null);
      setEmail(result.email ?? '');
      setPassword('');
      setMessage({ ok: true, text: result.email ? 'Email saved! · บันทึกอีเมลแล้ว!' : 'Email removed. · ลบอีเมลแล้ว' });
    } catch {
      setMessage({ ok: false, text: 'Network error, please try again. · เครือข่ายขัดข้อง กรุณาลองใหม่' });
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Email</h2>
      <p className={styles.note}>
        {saved ? (
          <>If you forget your password, we send a link here. · <span lang="th">หากลืมรหัสผ่าน เราจะส่งลิงก์ไปที่นี่</span></>
        ) : (
          <>⚠️ Without an email you can’t get back in if you forget your password. · <span lang="th">ถ้าไม่มีอีเมล จะกู้คืนรหัสผ่านไม่ได้</span></>
        )}
      </p>
      <form className={styles.passwordForm} onSubmit={submit}>
        <label className={styles.passwordField}>
          <span>Email · <span lang="th">อีเมล</span></span>
          <input
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required={!saved}
          />
        </label>
        <label className={styles.passwordField}>
          <span>Current password · <span lang="th">รหัสผ่านปัจจุบัน</span></span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {message ? (
          <p className={message.ok ? styles.formSuccess : styles.formError} role={message.ok ? 'status' : 'alert'}>
            {message.text}
          </p>
        ) : null}
        <button type="submit" className={styles.passwordButton} disabled={busy}>
          {busy ? 'Saving… · กำลังบันทึก…' : saved && !email.trim() ? 'Remove Email · ลบอีเมล' : 'Save Email · บันทึกอีเมล'}
        </button>
      </form>
    </section>
  );
}
