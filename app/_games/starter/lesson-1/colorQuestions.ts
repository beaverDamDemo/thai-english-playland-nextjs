// English content for the Colors lesson (also read by the Lesson Content page).
// Starter uses only the beginner colours: red, orange, yellow, green, blue, black, white
// (no purple, pink, brown or gray, even as wrong answers). Every right answer used by a
// picture needs at least two questions.
export type ColorQuestion = {
  q: string;
  options: string[];
  answer: number;
  icon?: string;
};

export const ALL_QUESTIONS: ColorQuestion[] = [
  {
    q: 'What color is the sky on a sunny day?',
    options: ['blue', 'green', 'red', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is grass?',
    options: ['blue', 'green', 'red', 'white'],
    answer: 1,
  },
  {
    q: 'What color is a banana? 🍌',
    options: ['black', 'blue', 'red', 'yellow'],
    answer: 3,
  },
  {
    q: 'What color is snow?',
    options: ['black', 'green', 'orange', 'white'],
    answer: 3,
  },
  {
    q: 'What color is a fire truck?',
    options: ['blue', 'green', 'red', 'white'],
    answer: 2,
  },
  {
    q: 'What color is coal?',
    options: ['black', 'blue', 'orange', 'white'],
    answer: 0,
  },
  {
    q: 'What color is the sky at night?',
    options: ['black', 'green', 'orange', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is a crow?',
    options: ['black', 'green', 'orange', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is a strawberry? 🍓',
    options: ['blue', 'green', 'red', 'white'],
    answer: 2,
  },
  {
    q: 'What color are leaves in autumn?',
    options: ['black', 'blue', 'orange', 'white'],
    answer: 2,
  },
  {
    q: 'What color is milk?',
    options: ['black', 'green', 'orange', 'white'],
    answer: 3,
  },
  {
    q: 'What color is the sun?',
    options: ['black', 'blue', 'green', 'yellow'],
    answer: 3,
  },
  {
    q: 'What color is a lemon? 🍋',
    options: ['black', 'blue', 'red', 'yellow'],
    answer: 3,
  },
  {
    q: 'What color is a carrot? 🥕',
    options: ['black', 'blue', 'orange', 'white'],
    answer: 2,
  },
  {
    q: 'What color is an orange fruit? 🍊',
    options: ['black', 'blue', 'orange', 'white'],
    answer: 2,
  },
  {
    q: 'What color is the ocean?',
    options: ['black', 'blue', 'orange', 'red'],
    answer: 1,
  },
  {
    q: 'What color is a tomato? 🍅',
    options: ['black', 'blue', 'red', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a cucumber? 🥒',
    options: ['black', 'green', 'orange', 'red'],
    answer: 1,
  },
  {
    q: 'What color is a blueberry? 🫐',
    options: ['blue', 'orange', 'white', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is a pumpkin? 🎃',
    options: ['black', 'blue', 'orange', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a cloud?',
    options: ['green', 'orange', 'red', 'white'],
    answer: 3,
  },
  {
    q: 'What color is rice? 🍚',
    options: ['blue', 'green', 'red', 'white'],
    answer: 3,
  },
  {
    q: 'What color is a zebra?',
    options: ['black and white', 'blue', 'red', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is a school bus?',
    options: ['black', 'blue', 'green', 'yellow'],
    answer: 3,
  },
  {
    q: 'What color is a watermelon on the outside? 🍉',
    options: ['blue', 'green', 'orange', 'white'],
    answer: 1,
  },
  {
    q: 'What color is a watermelon on the inside? 🍉',
    options: ['black', 'blue', 'red', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a polar bear?',
    options: ['blue', 'green', 'orange', 'white'],
    answer: 3,
  },
  {
    q: 'What color is a fox?',
    options: ['blue', 'green', 'orange', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a frog? 🐸',
    options: ['black', 'green', 'orange', 'white'],
    answer: 1,
  },
  {
    q: 'What color is a sunflower?',
    options: ['black', 'blue', 'green', 'yellow'],
    answer: 3,
  },
  {
    q: 'What color is a panda?',
    options: ['black and white', 'green', 'orange', 'yellow'],
    answer: 0,
  },
  {
    q: 'What color is a kiwi on the inside? 🥝',
    options: ['black', 'green', 'orange', 'red'],
    answer: 1,
  },
  {
    q: 'What color is a lime? 🍋‍🟩',
    options: ['black', 'blue', 'green', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a tiger?',
    options: ['blue', 'green', 'orange and black', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a cherry? 🍒',
    options: ['blue', 'green', 'red', 'white'],
    answer: 2,
  },
  {
    q: 'What color is a coconut on the outside? 🥥',
    options: ['black', 'blue', 'green', 'red'],
    answer: 2,
  },
  {
    q: 'What color are your teeth?',
    options: ['blue', 'green', 'orange', 'white'],
    answer: 3,
  },
  {
    q: 'What color are jeans? 👖',
    options: ['blue', 'orange', 'red', 'yellow'],
    answer: 0,
  },
];
