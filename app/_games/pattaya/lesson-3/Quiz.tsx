'use client';

import MazeQuiz, {
  type QuizQuestion,
} from '@/app/_games/maze/_components/MazeQuiz';

// Every question offers both "will" and the "be going to" form, so the learner has to read
// the clue in the sentence. The other two options are common mistakes ("will to", missing
// "be" or "to"). The right answer is always options[0]; MazeQuiz shuffles them.
const PLAN = 'A plan made before now → be going to (แผนที่ตัดสินใจไว้ก่อนแล้ว)';
const SIGN = 'We can see it coming now → be going to (เห็นสัญญาณอยู่ตรงหน้า)';
const NOW = 'Deciding right now → will (ตัดสินใจทันทีตอนพูด)';
const OFFER = 'Offering to help → will (เสนอตัวช่วยเหลือ)';
const PROMISE = 'A promise → will (ให้คำสัญญา)';

export const questions: QuizQuestion[] = [
  // be going to: a plan decided earlier
  {
    q: 'We bought the tickets last week. We _______ fly to Phuket on Friday.',
    options: ['are going to', 'will', 'will to', 'are go to'],
    answer: 0,
    why: PLAN,
  },
  {
    q: 'He packed his suitcase last night. He _______ travel tomorrow.',
    options: ['is going to', 'will', 'will to', 'going to'],
    answer: 0,
    why: PLAN,
  },
  {
    q: 'She has already decided. She _______ study English in London.',
    options: ['is going to', 'will', 'is go to', 'will to'],
    answer: 0,
    why: PLAN,
  },
  {
    q: 'My parents saved money all year. They _______ buy a new car.',
    options: ['are going to', 'will', 'will to', 'going to'],
    answer: 0,
    why: PLAN,
  },
  {
    q: 'I booked a table yesterday. I _______ have dinner on the beach tonight.',
    options: ['am going to', 'will', 'am go to', 'will to'],
    answer: 0,
    why: PLAN,
  },
  // be going to: we can see it coming
  {
    q: 'Look at those dark clouds! It _______ rain.',
    options: ['is going to', 'will', 'will to', 'is go to'],
    answer: 0,
    why: SIGN,
  },
  {
    q: 'Watch out! That glass _______ fall off the table!',
    options: ['is going to', 'will', 'going to', 'will to'],
    answer: 0,
    why: SIGN,
  },
  {
    q: 'The bus is stuck in traffic. We _______ be late for school.',
    options: ['are going to', 'will', 'will to', 'going to'],
    answer: 0,
    why: SIGN,
  },
  {
    q: 'The boat has a big hole in it. It _______ sink!',
    options: ['is going to', 'will', 'is go to', 'will to'],
    answer: 0,
    why: SIGN,
  },
  {
    q: 'He is running on the wet floor. He _______ slip!',
    options: ['is going to', 'will', 'going to', 'will to'],
    answer: 0,
    why: SIGN,
  },
  // will: deciding at the moment of speaking
  {
    q: 'The phone is ringing. Wait, I _______ answer it.',
    options: ['will', 'am going to', 'will to', 'am go to'],
    answer: 0,
    why: NOW,
  },
  {
    q: 'Tea or coffee? Hmm... I _______ have tea, please.',
    options: ['will', 'am going to', 'will to', 'going to'],
    answer: 0,
    why: NOW,
  },
  {
    q: 'Oh, the shop is closed. OK, I _______ come back tomorrow.',
    options: ['will', 'am going to', 'will to', 'am go to'],
    answer: 0,
    why: NOW,
  },
  {
    q: 'It is cold in here. Wait, I _______ close the window.',
    options: ['will', 'am going to', 'going to', 'will to'],
    answer: 0,
    why: NOW,
  },
  // will: offers
  {
    q: 'That bag looks heavy. I _______ carry it for you.',
    options: ['will', 'am going to', 'will to', 'going to'],
    answer: 0,
    why: OFFER,
  },
  {
    q: 'You don\'t understand the homework? Don\'t worry, I _______ help you.',
    options: ['will', 'am going to', 'will to', 'am go to'],
    answer: 0,
    why: OFFER,
  },
  {
    q: 'You forgot your wallet? No problem, I _______ pay for lunch.',
    options: ['will', 'am going to', 'going to', 'will to'],
    answer: 0,
    why: OFFER,
  },
  // will: promises
  {
    q: 'I promise I _______ call you every day.',
    options: ['will', 'am going to', 'will to', 'going to'],
    answer: 0,
    why: PROMISE,
  },
  {
    q: 'I promise I _______ be home before ten o\'clock.',
    options: ['will', 'am going to', 'will to', 'am go to'],
    answer: 0,
    why: PROMISE,
  },
  {
    q: 'Thank you for the money. I promise I _______ pay you back next week.',
    options: ['will', 'am going to', 'going to', 'will to'],
    answer: 0,
    why: PROMISE,
  },
];

const RULES: { form: string; uses: string; }[] = [
  { form: 'will', uses: 'decide now · offer · promise' },
  { form: 'be going to', uses: 'plan made before · we can see it coming' },
];

export default function Quiz({
  onComplete,
  primaryColor,
}: {
  onComplete: (score: number, total: number) => void;
  primaryColor: string;
}) {
  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: '4px 10px',
          alignItems: 'baseline',
          margin: '0 0 18px 0',
          padding: '10px 14px',
          borderRadius: '10px',
          background: 'linear-gradient(90deg, #e3f5fb 0%, #fdf3dc 100%)',
          border: '1px solid #b9e2ef',
          fontSize: '13px',
          color: '#2f4a55',
        }}
      >
        {RULES.map((r) => (
          <div key={r.form} style={{ display: 'contents' }}>
            <strong style={{ color: '#0b6e8f', whiteSpace: 'nowrap' }}>{r.form}</strong>
            <span>{r.uses}</span>
          </div>
        ))}
      </div>
      <MazeQuiz
        questions={questions}
        onComplete={onComplete}
        primaryColor={primaryColor}
        shuffleOptions
      />
    </>
  );
}
