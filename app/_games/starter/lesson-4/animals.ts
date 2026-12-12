export type AnimalRound = {
  animal: string;
  animalTh: string;
  animalEmoji: string;
  /** What the animal says when the water reaches it (no punctuation), e.g. 'Moo'. */
  sound: string;
  food: string;
  foodTh: string;
  foodEmoji: string;
};

export type AnimalLevel = {
  title: string;
  titleTh: string;
  // The blocking piece shown on cells where pipes cannot be placed.
  obstacle: { name: string; emoji: string };
  rounds: AnimalRound[];
  // Two animals start on the left; each must reach its own name.
  dual?: boolean;
};

// Solved grids needed to finish a level.
export const ROUNDS_PER_LEVEL = 1;

export const ANIMAL_LEVELS: AnimalLevel[] = [
  {
    title: 'Farm',
    titleTh: 'ฟาร์ม',
    obstacle: { name: 'Tree', emoji: '🌳' },
    rounds: [
      { animal: 'cow', sound: 'Moo', animalTh: 'วัว', animalEmoji: '🐄', food: 'grass', foodTh: 'หญ้า', foodEmoji: '🌿' },
      { animal: 'chicken', sound: 'Cluck cluck', animalTh: 'ไก่', animalEmoji: '🐔', food: 'corn', foodTh: 'ข้าวโพด', foodEmoji: '🌽' },
      { animal: 'pig', sound: 'Oink oink', animalTh: 'หมู', animalEmoji: '🐖', food: 'apple', foodTh: 'แอปเปิล', foodEmoji: '🍎' },
      { animal: 'duck', sound: 'Quack quack', animalTh: 'เป็ด', animalEmoji: '🦆', food: 'water', foodTh: 'น้ำ', foodEmoji: '💧' },
      { animal: 'sheep', sound: 'Baa', animalTh: 'แกะ', animalEmoji: '🐑', food: 'grass', foodTh: 'หญ้า', foodEmoji: '🌿' },
    ],
  },
  {
    title: 'Pets',
    titleTh: 'สัตว์เลี้ยง',
    obstacle: { name: 'Sofa', emoji: '🛋️' },
    dual: true,
    rounds: [
      { animal: 'dog', sound: 'Woof woof', animalTh: 'หมา', animalEmoji: '🐶', food: 'bone', foodTh: 'กระดูก', foodEmoji: '🦴' },
      { animal: 'cat', sound: 'Meow', animalTh: 'แมว', animalEmoji: '🐈', food: 'fish', foodTh: 'ปลา', foodEmoji: '🐟' },
      { animal: 'rabbit', sound: 'Sniff sniff', animalTh: 'กระต่าย', animalEmoji: '🐇', food: 'carrot', foodTh: 'แครอท', foodEmoji: '🥕' },
      { animal: 'bird', sound: 'Tweet tweet', animalTh: 'นก', animalEmoji: '🐦', food: 'seeds', foodTh: 'เมล็ดพืช', foodEmoji: '🌻' },
      { animal: 'horse', sound: 'Neigh', animalTh: 'ม้า', animalEmoji: '🐴', food: 'apple', foodTh: 'แอปเปิล', foodEmoji: '🍎' },
    ],
  },
  {
    title: 'Wild',
    titleTh: 'สัตว์ป่า',
    obstacle: { name: 'Rock', emoji: '🪨' },
    dual: true,
    rounds: [
      { animal: 'monkey', sound: 'Ooh ooh ah ah', animalTh: 'ลิง', animalEmoji: '🐒', food: 'banana', foodTh: 'กล้วย', foodEmoji: '🍌' },
      { animal: 'bear', sound: 'Grr', animalTh: 'หมี', animalEmoji: '🐻', food: 'honey', foodTh: 'น้ำผึ้ง', foodEmoji: '🍯' },
      { animal: 'panda', sound: 'Munch munch', animalTh: 'แพนด้า', animalEmoji: '🐼', food: 'bamboo', foodTh: 'ไผ่', foodEmoji: '🎋' },
      { animal: 'lion', sound: 'Roar', animalTh: 'สิงโต', animalEmoji: '🦁', food: 'meat', foodTh: 'เนื้อ', foodEmoji: '🥩' },
    ],
  },
  {
    title: 'Sea',
    titleTh: 'ทะเล',
    obstacle: { name: 'Wave', emoji: '🌊' },
    dual: true,
    rounds: [
      { animal: 'penguin', sound: 'Squawk', animalTh: 'เพนกวิน', animalEmoji: '🐧', food: 'fish', foodTh: 'ปลา', foodEmoji: '🐟' },
      { animal: 'dolphin', sound: 'Click click', animalTh: 'โลมา', animalEmoji: '🐬', food: 'squid', foodTh: 'ปลาหมึก', foodEmoji: '🦑' },
      { animal: 'whale', sound: 'Splash', animalTh: 'วาฬ', animalEmoji: '🐋', food: 'shrimp', foodTh: 'กุ้ง', foodEmoji: '🦐' },
      { animal: 'crab', sound: 'Snap snap', animalTh: 'ปู', animalEmoji: '🦀', food: 'shell', foodTh: 'เปลือกหอย', foodEmoji: '🐚' },
    ],
  },
];

// Rows (0-7) of the right-hand exits, varied per round.
export const EXIT_ROWS: number[][] = [
  [1, 3, 6],
  [2, 5, 7],
  [0, 3, 5],
  [1, 4, 7],
];
