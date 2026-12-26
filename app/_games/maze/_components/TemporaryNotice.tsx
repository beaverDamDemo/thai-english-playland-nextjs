import styles from './TemporaryNotice.module.css';

/** Height of the notice (see the CSS), added to the fixed-size maze page. */
export const TEMPORARY_NOTICE_HEIGHT = 56;

/** Shown on maze lessons whose status in curriculum.ts is "change": they get their own game later. */
export default function TemporaryNotice() {
  return (
    <div className={styles.notice} role="note">
      <span className={styles.icon} aria-hidden="true">
        🚧
      </span>
      <p>
        This game is temporary. A new game is coming!
        <span lang="th">เกมนี้เป็นเกมชั่วคราว จะมีเกมใหม่มาแทน</span>
      </p>
    </div>
  );
}
