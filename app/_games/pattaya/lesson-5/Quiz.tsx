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
  /** The last right answer also gave a bonus shot (three in a row). */
  gotBonus: boolean;
  verbs: VerbEntry[];
  onAnswer: (optionIndex: number) => void;
};

export default function Quiz({
  question,
  selected,
  feedback,
  gotBonus,
  verbs,
  onAnswer,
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
          <div className={styles.verbCell}>
            <span className={styles.verbLabel}>Base</span>
            <span className={styles.verbBase}>{question.verb.base}</span>
            <span className={styles.verbThai} lang="th">
              {question.verb.thai}
            </span>
          </div>
          {[
            { label: 'Past simple', word: question.verb.past, asked: question.askPast },
            { label: 'Past participle', word: question.verb.participle, asked: !question.askPast },
          ].map((form) => (
            <div key={form.label} className={styles.verbCell}>
              <span className={styles.verbLabel}>{form.label}</span>
              {/* The gap fills in once answered, so all three forms are seen together */}
              <span className={!form.asked ? styles.verbKnown : feedback ? styles.verbFilled : styles.verbBlank}>
                {form.asked && !feedback ? '____?' : form.word}
              </span>
            </div>
          ))}
        </div>

        <p className={styles.prompt}>
          What is the <strong>{label}</strong> of{' '}
          <strong>{question.verb.base.toLowerCase()}</strong>?
        </p>
        {thaiQuestion && thaiQuestion !== questionText && (
          <p className={styles.promptThai} lang="th">
            {thaiQuestion}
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
          role="status"
        >
          {feedback === 'correct'
            ? gotBonus
              ? '✓ 3 in a row! +2 shots · ถูก 3 ข้อติด! +2 นัด'
              : '✓ Correct! +1 shot · ถูกต้อง! +1 นัด'
            : feedback === 'wrong'
              ? `✗ The answer is (คำตอบคือ): ${question.correctAnswer}`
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
            📖 Show the verbs · ดูคำกริยา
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

    </>
  );
}
