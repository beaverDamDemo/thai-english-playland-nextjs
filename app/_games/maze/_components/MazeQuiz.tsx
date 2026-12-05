'use client';

import { useState } from 'react';
// The in-a-row count and the Flawless check run for the whole lesson visit (reset once by
// pingLessonOpen in MazePageComponent), not per 5-question round.
import { recordAnswer } from '@/app/_lib/client/quizStreak';
import { useThaiQuestion } from './useThaiQuestion';
import styles from './QuizButtons.module.css';
import { shuffleArray, shuffleOptions } from './shuffleUtils';

export type QuizQuestion = {
  q: string;
  thai?: string;
  options: string[];
  answer: number;
  /** Optional short reason, shown after a wrong answer (the quiz then waits longer). */
  why?: string;
};

type MazeQuizProps = {
  questions: QuizQuestion[];
  onComplete: (score: number, total: number) => void;
  primaryColor: string;
  shuffleOptions?: boolean;
};

export default function MazeQuiz({
  questions,
  onComplete,
  primaryColor,
  shuffleOptions: shouldShuffleOptions = false,
}: MazeQuizProps) {
  const [selectedQuestions] = useState(() => {
    const shuffled = shuffleArray(questions).slice(0, 5);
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
  const thaiQuestion = useThaiQuestion(
    selectedQuestions[current]?.thai ? '' : (selectedQuestions[current]?.q ?? ''),
  );

  function handleAnswer(index: number) {
    if (selectedIndex !== null) return;
    let newScore = score;
    const isCorrect = index === selectedQuestions[current].answer;
    recordAnswer(isCorrect);
    if (isCorrect) {
      newScore = score + 1;
      setScore(newScore);
    }
    setFeedbackIcon(isCorrect ? '✓' : '✗');
    setSelectedIndex(index);
    const why = isCorrect ? undefined : selectedQuestions[current].why;
    if (why) setWhyNote(why);
    const nextQuestion = current + 1;

    setTimeout(
      () => {
        setFeedbackIcon(null);
        setSelectedIndex(null);
        setWhyNote(null);
        if (nextQuestion >= selectedQuestions.length) {
          setFinished(true);
          onComplete(newScore, selectedQuestions.length);
        } else {
          setCurrent(nextQuestion);
        }
      },
      isCorrect ? 300 : why ? 2600 : 800,
    );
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
          You got {score} out of {selectedQuestions.length} correct answers.
        </p>
        <p
          style={{
            fontSize: '16px',
            color: primaryColor,
            margin: '10px 0',
            fontWeight: 'bold',
          }}
        >
          You will have {score} move{score !== 1 ? 's' : ''} to continue the maze!
        </p>
      </div>
    );
  }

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
        <p
          style={{
            margin: '15px 0',
            fontSize: '18px',
            fontWeight: '500',
            color: '#333',
          }}
        >
          {selectedQuestions[current].q}
        </p>
        {(selectedQuestions[current].thai ?? thaiQuestion) && (
          <p
            style={{
              margin: '5px 0 15px 0',
              fontSize: '14px',
              fontWeight: '400',
              color: '#666',
              fontStyle: 'italic',
            }}
          >
            ({selectedQuestions[current].thai ?? thaiQuestion})
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
        {selectedQuestions[current].options.map((opt, i) => (
          <button
            key={`${current}-${i}`}
            onClick={() => handleAnswer(i)}
            className={`${styles.quizOptionButton} ${
              selectedIndex !== null && i === selectedQuestions[current].answer
                ? styles.quizOptionCorrectFlash
                : ''
            }`}
            style={{
              backgroundColor:
                selectedIndex === null
                  ? primaryColor
                  : i === selectedQuestions[current].answer
                    ? '#4CAF50'
                    : primaryColor,
              fontStyle:
                selectedIndex !== null && i === selectedQuestions[current].answer
                  ? 'italic'
                  : undefined,
            }}
          >
            {opt}
          </button>
        ))}
      </div>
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
          }}
        >
          {whyNote}
        </p>
      )}
    </div>
  );
}
