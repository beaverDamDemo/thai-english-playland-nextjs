// Chiang Mai lesson 5: Family Members
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// Each sentence says exactly how the person is related, so only one word fits (no
// "my ___ is older than me", where brother and sister are both right). The right answer
// is always options[0]; MazeQuiz shuffles them.
const GRAND = "Your parent's mother → grandmother (ย่า / ยาย) · parent's father → grandfather (ปู่ / ตา)";
const AUNT_UNCLE = "Your parent's sister → aunt (ป้า / น้า / อา) · parent's brother → uncle (ลุง / น้า / อา)";
const COUSIN = "The child of your aunt or uncle → cousin (ลูกพี่ลูกน้อง)";
const SIBLING = 'Same parents: a boy → brother (พี่ชาย / น้องชาย) · a girl → sister (พี่สาว / น้องสาว)';
const GROUP = 'mother + father → parents (พ่อแม่) · brothers + sisters → siblings (พี่น้อง) · grandma + grandpa → grandparents';
const CHILD = "A parent's boy → son (ลูกชาย) · a parent's girl → daughter (ลูกสาว)";
const MARRIED = 'In a married couple: the man → husband (สามี) · the woman → wife (ภรรยา)';

export const questions: QuizQuestion[] = [
  // grandparents
  { q: "My mother's mother is my _______.", options: ['grandmother', 'aunt', 'sister', 'cousin'], answer: 0, why: GRAND },
  { q: "My father's father is my _______.", options: ['grandfather', 'uncle', 'brother', 'son'], answer: 0, why: GRAND },
  { q: "My father's mother is my _______.", options: ['grandmother', 'mother', 'aunt', 'daughter'], answer: 0, why: GRAND },
  // aunts and uncles
  { q: "My mother's sister is my _______.", options: ['aunt', 'grandmother', 'sister', 'daughter'], answer: 0, why: AUNT_UNCLE },
  { q: "My father's brother is my _______.", options: ['uncle', 'grandfather', 'brother', 'son'], answer: 0, why: AUNT_UNCLE },
  { q: 'My grandfather has two sons: my father and my _______.', options: ['uncle', 'brother', 'cousin', 'son'], answer: 0, why: AUNT_UNCLE },
  { q: "My cousin's mother is my _______.", options: ['aunt', 'sister', 'grandmother', 'daughter'], answer: 0, why: AUNT_UNCLE },
  // cousins
  { q: "My aunt's son is my _______.", options: ['cousin', 'brother', 'uncle', 'father'], answer: 0, why: COUSIN },
  { q: "My uncle's daughter is my _______.", options: ['cousin', 'sister', 'aunt', 'mother'], answer: 0, why: COUSIN },
  // brothers and sisters
  { q: "Tom's parents have a daughter too. She is Tom's _______.", options: ['sister', 'brother', 'cousin', 'aunt'], answer: 0, why: SIBLING },
  { q: "Mai's parents have a son too. He is Mai's _______.", options: ['brother', 'sister', 'cousin', 'uncle'], answer: 0, why: SIBLING },
  // group words
  { q: 'My mother and my father are my _______.', options: ['parents', 'grandparents', 'cousins', 'siblings'], answer: 0, why: GROUP },
  { q: 'My brothers and sisters are my _______.', options: ['siblings', 'parents', 'cousins', 'grandparents'], answer: 0, why: GROUP },
  { q: 'My grandmother and grandfather are my _______.', options: ['grandparents', 'parents', 'siblings', 'cousins'], answer: 0, why: GROUP },
  { q: '"Do you have any brothers or sisters?" "No, I don\'t have any _______."', options: ['siblings', 'parents', 'grandparents', 'uncles'], answer: 0, why: GROUP },
  // children
  { q: 'Mr. Somchai has a baby boy. The boy is his _______.', options: ['son', 'daughter', 'brother', 'father'], answer: 0, why: CHILD },
  { q: 'Mrs. Nok has a little girl. The girl is her _______.', options: ['daughter', 'son', 'sister', 'mother'], answer: 0, why: CHILD },
  // husband and wife
  { q: "Anna married Ben. Ben is Anna's _______.", options: ['husband', 'wife', 'brother', 'son'], answer: 0, why: MARRIED },
  { q: "Ben married Anna. Anna is Ben's _______.", options: ['wife', 'husband', 'sister', 'daughter'], answer: 0, why: MARRIED },
  { q: "My mother is my father's _______.", options: ['wife', 'husband', 'sister', 'daughter'], answer: 0, why: MARRIED },
];

const RULES: QuizRule[] = [
  { form: 'grandmother / grandfather', uses: "your parent's mother / father" },
  { form: 'aunt / uncle', uses: "your parent's sister / brother" },
  { form: 'cousin', uses: "your aunt's or uncle's child" },
  { form: 'son / daughter', uses: "a parent's boy / girl" },
  { form: 'husband / wife', uses: 'a married man / woman' },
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
      <QuizRules rules={RULES} />
      <MazeQuiz questions={questions} onComplete={onComplete} primaryColor={primaryColor} shuffleOptions />
    </>
  );
}
