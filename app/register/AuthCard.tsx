import type { ReactNode } from 'react';
import styles from './register.module.css';

export type Bilingual = { en: string; th: string };

/** Page frame for the small sign-in pages (forgot and reset password), in the log-in colours. */
export function AuthCard({ heading, children }: { heading: Bilingual; children: ReactNode }) {
  return (
    <main className={styles.container} data-mode="login">
      <div className={styles.inner}>
        <header className={styles.logo}>
          <p className={styles.title}>
            Thai English Playland
            <span className={styles.titleThai} lang="th">ไทยอิงลิชเพลย์แลนด์</span>
          </p>
        </header>
        <section className={styles.card}>
          <h1 className={styles.heading}>
            {heading.en}
            <span className={styles.thai} lang="th">{heading.th}</span>
          </h1>
          {children}
        </section>
      </div>
    </main>
  );
}

/** Messages come as "English · ไทย"; the Thai goes on its own line. */
export function AuthMessage({ text, ok = false }: { text: string; ok?: boolean }) {
  const [en, th] = text.split(' · ');
  return (
    <p className={ok ? styles.success : styles.error} role={ok ? 'status' : 'alert'}>
      <span aria-hidden="true">{ok ? '📬' : '🙈'}</span>
      <span className={styles.errorText}>
        <span>{en}</span>
        {th ? <span className={styles.thai} lang="th">{th}</span> : null}
      </span>
    </p>
  );
}

export function SubmitButton({ busy, text }: { busy: boolean; text: Bilingual }) {
  return (
    <button className={styles.submit} type="submit" disabled={busy}>
      {busy ? 'Please wait…' : text.en}
      <span className={styles.submitThai} lang="th">{busy ? 'กรุณารอสักครู่…' : text.th}</span>
    </button>
  );
}
