'use client';

import { useState, type FormEvent } from 'react';
import styles from './settings.module.css';

const MIN_LENGTH = 8;

/** Settings card: change the password (current one, new one twice). */
export default function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < MIN_LENGTH) {
      setMessage({ ok: false, text: 'The new password must be at least 8 characters. · รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร' });
      return;
    }
    if (newPassword !== repeatPassword) {
      setMessage({ ok: false, text: 'The two new passwords are not the same. · รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setMessage({ ok: false, text: result.error ?? 'Could not change the password. · เปลี่ยนรหัสผ่านไม่สำเร็จ' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setRepeatPassword('');
      setMessage({ ok: true, text: 'Password changed! · เปลี่ยนรหัสผ่านแล้ว!' });
    } catch {
      setMessage({ ok: false, text: 'Network error, please try again. · เครือข่ายขัดข้อง กรุณาลองใหม่' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Change Password</h2>
      <p className={styles.note}>
        Other devices will be signed out. · <span lang="th">อุปกรณ์อื่นจะออกจากระบบ</span>
      </p>
      <form className={styles.passwordForm} onSubmit={submit}>
        <label className={styles.passwordField}>
          <span>Current password · <span lang="th">รหัสผ่านปัจจุบัน</span></span>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
        </label>
        <label className={styles.passwordField}>
          <span>New password · <span lang="th">รหัสผ่านใหม่</span></span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />
        </label>
        <label className={styles.passwordField}>
          <span>New password again · <span lang="th">รหัสผ่านใหม่อีกครั้ง</span></span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            value={repeatPassword}
            onChange={(event) => setRepeatPassword(event.target.value)}
            required
          />
        </label>
        {message ? (
          <p className={message.ok ? styles.formSuccess : styles.formError} role={message.ok ? 'status' : 'alert'}>
            {message.text}
          </p>
        ) : null}
        <button type="submit" className={styles.passwordButton} disabled={busy}>
          {busy ? 'Saving… · กำลังบันทึก…' : 'Change Password · เปลี่ยนรหัสผ่าน'}
        </button>
      </form>
    </section>
  );
}
