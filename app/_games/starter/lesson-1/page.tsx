'use client';
import dynamic from 'next/dynamic';

// Phaser needs the browser, so the game is only rendered on the client.
const LetterCrane = dynamic(() => import('./LetterCrane'), { ssr: false });

export default function Page() {
  return <LetterCrane />;
}
