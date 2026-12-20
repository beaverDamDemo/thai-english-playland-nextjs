'use client';

import { useEffect, useState } from 'react';
// The in-a-row count and the Flawless check run for the whole lesson visit (reset once by
// pingLessonOpen in MazePageComponent), not per 5-question round.
import { recordAnswer } from '@/app/_lib/client/quizStreak';
// With the Starter rules every tap is saved at once, like the Starter and Chiang Mai games.
import { recordAnswer as saveAnswer } from '@/app/_lib/client/progress';
import { speak } from '@/app/_lib/client/speech';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { useThaiQuestion } from './useThaiQuestion';
import QuizRules, { type QuizRule } from './QuizRules';
import styles from './QuizButtons.module.css';
import { shuffleArray, shuffleOptions } from './shuffleUtils';

export type QuizQuestion = {
  q: string;
  thai?: string;
  options: string[];
  answer: number;
  /** Optional short reason, shown after a wrong answer (the quiz then waits longer). */
  why?: string;
  /** Optional situation shown above the sentence, not read aloud (e.g. "☕ in my hand"). */
  clue?: string;
  /**
   * How hard it is: 1 basic (the default), 2 a step further, 3 the traps. Round 1 of a
   * lesson visit asks only level 1, round 2 adds level 2, round 3 on asks everything.
   */
  level?: 1 | 2 | 3;
};

type MazeQuizProps = {
  questions: QuizQuestion[];
  /**
   * Called when the round ends. `answersSaved` means each tap was already saved (Starter
   * rules), so the page only adds the moves earned and must not count the answers again.
   */
  onComplete: (score: number, total: number, info?: { answersSaved: boolean }) => void;
  primaryColor: string;
  shuffleOptions?: boolean;
  /**
   * The Starter rules (see starter/_components/hint.ts): a wrong tap does not move on, the
   * right answer shines after 2 wrong taps, the sentence is read aloud (🔊 hears it again),
   * and the score counts the questions answered right on the first try.
   */
  starterRules?: boolean;
  /** A short rules box above the question. */
  rules?: QuizRule[];
  /** What a point buys in the game after the quiz, e.g. "card" (default "move"). */
  rewardWord?: string;
  /** Where the points go, e.g. "to draw" (default "to continue the maze"). */
  rewardUse?: string;
  /** Which quiz round of this lesson visit this is (1 = first), for question levels. */
  round?: number;
};

const BLANK = /_{3,}/;
const QUESTION_COUNT = 5;

const levelOf = (question: QuizQuestion): number => question.level ?? 1;

/**
 * The questions for one round: only the levels open in this round (if that leaves too few,
 * the next level too), picked at random, easier ones first. Without levels: 5 at random.
 */
function pickRound(questions: QuizQuestion[], round: number): QuizQuestion[] {
  let maxLevel = Math.min(3, Math.max(1, round));
  let pool = questions.filter((question) => levelOf(question) <= maxLevel);
  while (pool.length < QUESTION_COUNT && maxLevel < 3) {
    maxLevel += 1;
    pool = questions.filter((question) => levelOf(question) <= maxLevel);
  }
  return shuffleArray(pool)
    .slice(0, QUESTION_COUNT)
    .sort((a, b) => levelOf(a) - levelOf(b));
}

/** The sentence with the gap read as a pause ("She ... a cat."). */
function gapSentence(question: QuizQuestion): string {
  return question.q.replace(BLANK, '...');
}

/**
 * The sentence with the right answer in the gap. An answer starting with "—" means
 * "no word": the gap closes up. A sentence that starts with the gap gets a capital.
 */
function fullSentence(question: QuizQuestion): string {
  const answer = question.options[question.answer];
  const sentence = answer.startsWith('—')
    ? question.q.replace(/_{3,} ?/, '')
    : question.q.replace(BLANK, answer);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export default function MazeQuiz({
  questions,
  onComplete,
  primaryColor,
  shuffleOptions: shouldShuffleOptions = false,
  starterRules = false,
  rules,
  rewardWord = 'move',
  rewardUse = 'to continue the maze',
  round = 1,
}: MazeQuizProps) {
  const [selectedQuestions] = useState(() => {
    const shuffled = pickRound(questions, round);
    if (shouldShuffleOptions) {
      return shuffled.map((q) => {
        const shuffledOptions = shuffleOptions(q.options);
        const newAnswerIndex = shuffledOptions.indexOf(q.options[q.answer]);
        return { ...q, options: shuffledOptions, answer: newAnswerIndex };
      });
    }
    return shuffled;
  });

  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedbackIcon, setFeedbackIcon] = useState<'✓' | '✗' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [whyNote, setWhyNote] = useState<string | null>(null);
  // Starter rules only.
  const [misses, setMisses] = useState(0);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const question = selectedQuestions[current];
  const thaiQuestion = useThaiQuestion(question?.thai ? '' : (question?.q ?? ''));

  // Starter rules: read each new question aloud (🔊 repeats it).
  useEffect(() => {
    if (starterRules && question) speak(gapSentence(question));
  }, [starterRules, question]);

  function goNext(newScore: number) {
    const nextQuestion = current + 1;
    setFeedbackIcon(null);
    setSelectedIndex(null);
    setWhyNote(null);
    setMisses(0);
    setWrongIndex(null);
    if (nextQuestion >= selectedQuestions.length) {
      setFinished(true);
      onComplete(newScore, selectedQuestions.length, { answersSaved: starterRules });
    } else {
      setCurrent(nextQuestion);
    }
  }

  function handleStarterAnswer(index: number) {
    if (selectedIndex !== null) return;
    if (index === question.answer) {
      saveAnswer(true);
      const newScore = misses === 0 ? score + 1 : score;
      setScore(newScore);
      setFeedbackIcon('✓');
      setSelectedIndex(index);
      setWhyNote(null);
      speak(fullSentence(question));
      setTimeout(() => goNext(newScore), 1500);
      return;
    }
    if (misses === 0) saveAnswer(false);
    setMisses((count) => count + 1);
    setFeedbackIcon('✗');
    setWrongIndex(index);
    if (question.why) setWhyNote(question.why);
    setTimeout(() => {
      setFeedbackIcon(null);
      setWrongIndex(null);
    }, 500);
  }

  function handleAnswer(index: number) {
    if (starterRules) {
      handleStarterAnswer(index);
      return;
    }
    if (selectedIndex !== null) return;
    let newScore = score;
    const isCorrect = index === question.answer;
    recordAnswer(isCorrect);
    if (isCorrect) {
      newScore = score + 1;
      setScore(newScore);
    }
    setFeedbackIcon(isCorrect ? '✓' : '✗');
    setSelectedIndex(index);
    const why = isCorrect ? undefined : question.why;
    if (why) setWhyNote(why);

    setTimeout(() => goNext(newScore), isCorrect ? 300 : why ? 2600 : 800);
  }

  if (finished) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2
          style={{
            color: primaryColor,
            fontSize: '24px',
            margin: '0 0 15px 0',
          }}
        >
          Quiz Complete!
        </h2>
        <p style={{ fontSize: '16px', color: '#333', margin: '10px 0' }}>
          {starterRules
            ? `${score} of ${selectedQuestions.length} right on the first try.`
            : `You got ${score} out of ${selectedQuestions.length} correct answers.`}
        </p>
        <p
          style={{
            fontSize: '16px',
            color: primaryColor,
            margin: '10px 0',
            fontWeight: 'bold',
          }}
        >
          You will have {score} {rewardWord}{score !== 1 ? 's' : ''} {rewardUse}!
        </p>
      </div>
    );
  }

  const answered = selectedIndex !== null;
  const hint = starterRules && showsHint(misses) && !answered;
  const thaiLine = question.thai ?? thaiQuestion;

  return (
    <div
      key={current}
      className={styles.questionSlide}
      style={{ padding: '0', position: 'relative' }}
    >
      {feedbackIcon && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontSize: '80px',
            fontWeight: 'bold',
            zIndex: 2000,
            pointerEvents: 'none',
            animation: 'feedbackFadeOut 0.3s ease-out forwards',
            color: feedbackIcon === '✓' ? '#4CAF50' : '#F44336',
            textShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          {feedbackIcon}
        </div>
      )}
      <style>{`
        @keyframes feedbackFadeOut {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.5);
          }
        }
      `}</style>
      {rules && <QuizRules rules={rules} />}
      <div style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '25px',
          }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: 'bold',
              fontSize: '14px',
              color: '#666',
            }}
          >
            Question {current + 1} of {selectedQuestions.length}
          </p>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{
                backgroundColor: primaryColor,
                width: `${(current / selectedQuestions.length) * 100}%`,
              }}
            />
          </div>
        </div>
        {question.clue && <p className={styles.clueLine}>{question.clue}</p>}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <p
            style={{
              margin: '15px 0',
              fontSize: '18px',
              fontWeight: '500',
              color: '#333',
              flex: 1,
            }}
          >
            {answered && starterRules ? fullSentence(question) : question.q}
          </p>
          {starterRules && (
            <button
              type="button"
              className={styles.hearButton}
              onClick={() => speak(answered ? fullSentence(question) : gapSentence(question))}
              aria-label="Hear it again"
              title="Hear it again · ฟังอีกครั้ง"
            >
              🔊
            </button>
          )}
        </div>
        {thaiLine && (
          <p
            style={{
              margin: '5px 0 15px 0',
              fontSize: '14px',
              fontWeight: '400',
              color: '#666',
              fontStyle: 'italic',
            }}
          >
            ({thaiLine})
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
        {question.options.map((opt, i) => (
          <button
            key={`${current}-${i}`}
            onClick={() => handleAnswer(i)}
            className={[
              styles.quizOptionButton,
              answered && i === question.answer ? styles.quizOptionCorrectFlash : '',
              wrongIndex === i ? styles.quizOptionWrong : '',
              hint && i === question.answer ? hintStyles.shine : '',
            ].join(' ')}
            style={{
              backgroundColor:
                !answered
                  ? primaryColor
                  : i === question.answer
                    ? '#4CAF50'
                    : primaryColor,
              fontStyle:
                answered && i === question.answer
                  ? 'italic'
                  : undefined,
            }}
          >
            {opt}
          </button>
        ))}
      </div>
      {hint && (
        <p role="status" className={styles.hintLine}>
          {HINT_TEXT}
        </p>
      )}
      {whyNote && (
        <p
          role="status"
          style={{
            margin: '14px 0 0 0',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: '#FFF4E5',
            border: '1px solid #FFB74D',
            color: '#5D3A00',
            fontSize: '14px',
            fontWeight: 600,
            whiteSpace: 'pre-line',
          }}
        >
          {whyNote}
        </p>
      )}
    </div>
  );
}
