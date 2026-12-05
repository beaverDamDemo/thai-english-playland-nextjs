'use client';

import { useState } from 'react';
import { useThaiQuestion } from '../../maze/_components/useThaiQuestion';
import styles from './TankGame.module.css';

export type VerbEntry = {
  base: string;
  /** Thai meaning of the verb, shown next to it. */
  thai: string;
  past: string;
  participle: string;
  distractors?: string[];
};

export type QuizQuestion = {
  verb: VerbEntry;
  askPast: boolean;
  correctAnswer: string;
  options: string[];
};

type QuizProps = {
  question: QuizQuestion;
  selected: number | null;
  feedback: 'correct' | 'wrong' | null;
  shotsEarned: number;
  verbs: VerbEntry[];
  onAnswer: (optionIndex: number) => void;
  onSkipToShoot?: () => void;
};

export default function Quiz({
  question,
  selected,
  feedback,
  shotsEarned,
  verbs,
  onAnswer,
  onSkipToShoot,
}: QuizProps) {
  const label = question.askPast ? 'past simple' : 'past participle';
  const questionText = `What is the ${label} of ${question.verb.base.toLowerCase()}?`;
  const thaiQuestion = useThaiQuestion(questionText);
  // Hidden by default so the answer has to come from memory; a new question
  // remounts this component (see `key` in page.tsx), which hides it again.
  const [showVerbs, setShowVerbs] = useState(false);

  return (
    <>
      <div className={styles.panel}>
        <div className={styles.verbTable}>
          <div className={styles.verbRow}>
            <span className={styles.verbLabel}>Base</span>
            <span className={styles.verbBase}>
              {question.verb.base}{' '}
              <span className={styles.verbThai} lang="th">
                ({question.verb.thai})
              </span>
            </span>
          </div>
          <div className={styles.verbRow}>
            <span className={styles.verbLabel}>Past simple</span>
            <span
              className={question.askPast ? styles.verbBlank : styles.verbKnown}
            >
              {question.askPast ? '______?' : question.verb.past}
            </span>
          </div>
          <div className={styles.verbRow}>
            <span className={styles.verbLabel}>Past participle</span>
            <span
              className={
                !question.askPast ? styles.verbBlank : styles.verbKnown
              }
            >
              {!question.askPast ? '______?' : question.verb.participle}
            </span>
          </div>
        </div>

        <p className={styles.prompt}>
          What is the <strong>{label}</strong> of{' '}
          <strong>{question.verb.base.toLowerCase()}</strong>?
        </p>
        {thaiQuestion && thaiQuestion !== questionText && (
          <p
            style={{
              margin: '0 0 8px 0',
              fontSize: '14px',
              fontWeight: '400',
              color: '#666',
              fontStyle: 'italic',
            }}
          >
            ({thaiQuestion})
          </p>
        )}

        <div className={styles.optionGrid}>
          {question.options.map((opt, i) => {
            let cls = styles.optionButton;
            if (selected !== null) {
              if (opt === question.correctAnswer) cls = styles.optionCorrect;
              else if (i === selected) cls = styles.optionWrong;
            }
            return (
              <button
                key={i}
                className={cls}
                onClick={() => onAnswer(i)}
                disabled={selected !== null}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <p
          className={
            feedback === 'correct' ? styles.feedbackGood : styles.feedbackBad
          }
          style={{ opacity: feedback ? 1 : 0, minHeight: '24px' }}
        >
          {feedback === 'correct'
            ? '✓ Correct! +1 shot'
            : feedback === 'wrong'
              ? `✗ The answer is: ${question.correctAnswer}`
              : '\u00a0'}
        </p>
      </div>

      {!showVerbs ? (
        <div className={styles.skipWrap}>
          <button
            type="button"
            className={styles.refToggle}
            onClick={() => setShowVerbs(true)}
          >
            📖 Show all verbs
          </button>
        </div>
      ) : (
        <div className={styles.refCard}>
          <p className={styles.refTitle}>Reference</p>
          <table className={styles.refTable}>
            <thead>
              <tr>
                <th>Base</th>
                <th>Past Simple</th>
                <th>Past Participle</th>
              </tr>
            </thead>
            <tbody>
              {verbs.map((v) => (
                <tr key={v.base}>
                  <td>
                  {v.base}{' '}
                  <span className={styles.verbThai} lang="th">
                    ({v.thai})
                  </span>
                </td>
                  <td>{v.past}</td>
                  <td>{v.participle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {shotsEarned > 0 && onSkipToShoot && (
        <div className={styles.skipWrap}>
          <button className={styles.skipButton} onClick={onSkipToShoot}>
            Go shoot ({shotsEarned} shots ready) →
          </button>
        </div>
      )}
    </>
  );
}
