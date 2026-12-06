'use client';

import { useState } from 'react';
// The in-a-row count and the Flawless check run for the whole lesson visit (reset once by
// pingLessonOpen in MazePageComponent), not per 5-question round.
import { recordAnswer } from '@/app/_lib/client/quizStreak';
import { useThaiQuestion } from '../../maze/_components/useThaiQuestion';
import styles from '../../maze/_components/QuizButtons.module.css';
import type { Question } from '../types';

export const questions: Question[] = [
  {
    q: 'There _______ a cat on the sofa.',
    options: ['are', 'have', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ two apples in the bowl.',
    options: ['are', "aren't", 'is', 'was'],
    answer: 0,
  },
  {
    q: 'There _______ a book on the table.',
    options: ['are', 'do', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ any milk in the fridge.',
    options: ['are', 'has', 'is', "isn't"],
    answer: 3,
  },
  {
    q: 'There _______ three chairs in the room.',
    options: ['are', 'have', 'is', 'was'],
    answer: 0,
  },
  {
    q: 'There _______ a dog in the garden.',
    options: ['are', 'does', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ many students in class today.',
    options: ['are', 'has', 'is', 'was'],
    answer: 0,
  },
  {
    q: 'There _______ a red car outside the house.',
    options: ['are', 'is', "isn't", 'were'],
    answer: 1,
  },
  {
    q: 'There _______ two windows in my bedroom.',
    options: ['are', 'do', 'has', 'is'],
    answer: 0,
  },
  {
    q: 'There _______ a problem with the computer.',
    options: ['are', 'did', 'is', "isn't"],
    answer: 2,
  },

  // negative-focus items. When the sentence already has "no" or "not", the verb stays
  // positive: "There are no chairs", never "There isn't no chairs".
  {
    q: 'There _______ any sugar left.',
    options: ['are', 'do', 'is', "isn't"],
    answer: 3,
  },
  {
    q: 'There _______ no chairs in the hall.',
    options: ['are', 'have', 'is', "isn't"],
    answer: 0,
  },
  {
    q: 'There _______ not many buses today.',
    options: ['are', "aren't", 'is', 'have'],
    answer: 0,
  },

  // mixed practice
  {
    q: 'There _______ a phone on the desk.',
    options: ['are', 'have', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ five books in the bag.',
    options: ['are', "aren't", 'is', 'was'],
    answer: 0,
  },
  {
    q: 'There _______ a letter for you.',
    options: ['are', 'do', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ two eggs in the box.',
    options: ['are', 'have', 'is', 'was'],
    answer: 0,
  },
  {
    q: 'There _______ a light in the kitchen.',
    options: ['are', 'do', 'is', "isn't"],
    answer: 2,
  },
  {
    q: 'There _______ many trees in the park.',
    options: ['are', 'has', 'is', 'was'],
    answer: 0,
  },

  // comprehension / meaning items
  {
    q: "If you see 'There are 0 cookies', that means there _______ any cookies.",
    options: ['are', "aren't", 'is', 'was'],
    answer: 1,
  },
  {
    q: 'Choose the correct sentence:',
    options: [
      'There are a pen on the desk.',
      'There are is a pen on the desk.',
      'There is a pen on the desk.',
      'There is pens on the desk.',
    ],
    answer: 2,
  },
  {
    q: 'There _______ a lot of water in the bottle.',
    options: ['are', 'do', 'have', 'is'],
    answer: 3,
  },
  {
    q: 'There _______ two people at the door.',
    options: ['are', 'has', 'is', 'was'],
    answer: 0,
  },
];

export default function Quiz({
  onComplete,
  primaryColor = '#E63946',
}: {
  onComplete: (score: number, total: number) => void;
  primaryColor?: string;
}) {
  const [selectedQuestions] = useState(() => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 5);
  });

  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedbackIcon, setFeedbackIcon] = useState<'✓' | '✗' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const thaiQuestion = useThaiQuestion(selectedQuestions[current]?.q ?? '');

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
    const nextQuestion = current + 1;

    setTimeout(
      () => {
        setFeedbackIcon(null);
        setSelectedIndex(null);
        if (nextQuestion >= selectedQuestions.length) {
          setFinished(true);
          onComplete(newScore, selectedQuestions.length);
        } else {
          setCurrent(nextQuestion);
        }
      },
      isCorrect ? 300 : 800,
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
          Roulette Quiz Complete!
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
          You earned {score} roulette credit{score !== 1 ? 's' : ''}!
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

        <h2 className={styles.englishPrompt}>{selectedQuestions[current].q}</h2>
        <p className={styles.thaiPrompt}>{thaiQuestion || '\u00a0'}</p>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
        {selectedQuestions[current].options.map((option, idx) => (
          <button
            key={idx}
            onClick={() => handleAnswer(idx)}
            className={`${styles.quizOptionButton} ${
              selectedIndex !== null &&
              idx === selectedQuestions[current].answer
                ? styles.quizOptionCorrectFlash
                : ''
            }`}
            style={{
              backgroundColor:
                selectedIndex === null
                  ? primaryColor
                  : idx === selectedQuestions[current].answer
                    ? '#4CAF50'
                    : primaryColor,
              fontStyle:
                selectedIndex !== null &&
                idx === selectedQuestions[current].answer
                  ? 'italic'
                  : undefined,
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
