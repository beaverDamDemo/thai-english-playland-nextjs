'use client';

import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import * as Phaser from 'phaser';
import { usePathname } from 'next/navigation';
import { getLessonByHref } from '@/app/_games/curriculum';
import MazeHeader from './MazeHeader';
import TemporaryNotice, { TEMPORARY_NOTICE_HEIGHT } from './TemporaryNotice';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import dynamic from 'next/dynamic';
import type { CSSProperties, FC, MouseEvent, ReactNode } from 'react';
import { pingLessonOpen, saveProgressDelta } from '@/app/_lib/client/progress';
import type { FooterGame } from '@/app/_components/GameFooter';

const TOTAL_LESSONS = 9;

interface MazePageProps {
  MazeScene: Phaser.Types.Scenes.SceneType;
  Quiz: React.ComponentType<Record<string, unknown>>;
  lessonNumber: number;
  lessonTitle: string;
  themeColor: string;
  themeColorDark: string;
  backgroundGradient: string;
  columns?: number;
  showWinScreen?: boolean;
  totalLessons?: number;
  statsKey?: string;
  unlockedKey?: string;
  pendingUnlockKey?: string;
  backHref?: string;
  returnHref?: string;
  returnLabel?: string;
  gameModeOverride?: string;
  /** Shared-maze lessons: the maze's look (see mazeThemes.ts), passed to the scene's registry. */
  mazeTheme?: string;
  /** Shown over the top-right corner of the maze, e.g. the theme 🎲 button. */
  mazeControl?: ReactNode;
}

const MazePageComponent: FC<MazePageProps> = ({
  MazeScene,
  Quiz,
  lessonNumber,
  lessonTitle,
  themeColor,
  themeColorDark,
  backgroundGradient,
  columns = 21,
  showWinScreen = true,
  totalLessons = TOTAL_LESSONS,
  statsKey = 'englishMazeStats',
  backHref = '/zones/chiang-mai',
  returnHref = '/zones/chiang-mai',
  returnLabel = 'Return to Map',
  gameModeOverride,
  mazeTheme,
  mazeControl,
}) => {
  const [score, setScore] = useState(0);
  const [maxMoves, setMaxMoves] = useState(0);
  // Quiz rounds finished this visit; a quiz with levels opens up harder questions as it grows.
  const [roundsDone, setRoundsDone] = useState(0);
  const [showQuizOverlay, setShowQuizOverlay] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [scale, setScale] = useState(1);
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);
  const [minBoxHeight, setMinBoxHeight] = useState(0);
  const gameRef = useRef<Phaser.Game | null>(null);

  // Lessons marked "change" in curriculum.ts will get their own game: say so above the maze.
  const isTemporary = getLessonByHref(usePathname())?.status === 'change';
  const noticeHeight = isTemporary ? TEMPORARY_NOTICE_HEIGHT : 0;

  const desktopWidth = 1200;
  const mobileWidth = 504;

  // Calculate height dynamically based on columns
  const tileSize = mobileWidth / columns;
  const mazeHeight = 21 * tileSize;
  const buttonsSpace = columns < 19 ? 250 : 200;
  const mobileHeight = mazeHeight + buttonsSpace;
  const desktopHeight = Math.max(800, mazeHeight + buttonsSpace) + noticeHeight;

  // The look of the header and footer. Stats go to the lesson's zone (see saveProgressDelta).
  const gameMode = (gameModeOverride ??
    (statsKey === 'englishCasinoStats' ? 'casino' : 'maze')) as FooterGame;

  const saveStats = (delta: {
    correctAnswers?: number;
    wrongAnswers?: number;
    quizAttempts?: number;
    totalMovesEarned?: number;
    unlockedLessons?: number;
    completed?: boolean;
  }) => {
    void saveProgressDelta({
      correct_answers: delta.correctAnswers,
      wrong_answers: delta.wrongAnswers,
      quiz_attempts: delta.quizAttempts,
      total_moves_earned: delta.totalMovesEarned,
      unlocked_lessons: delta.unlockedLessons,
      completed: delta.completed,
    });
  };

  useEffect(() => {
    pingLessonOpen();
  }, [lessonNumber]);

  const handleQuizComplete = (
    finalScore: number,
    totalQuestions: number,
    info?: { answersSaved: boolean },
  ) => {
    setRoundsDone((count) => count + 1);
    setMaxMoves(finalScore);
    setScore(finalScore);
    if (info?.answersSaved) {
      // The quiz saved every tap already (MazeQuiz starterRules): only the moves are new.
      saveStats({ totalMovesEarned: finalScore });
    } else {
      const wrongCount = Math.max(0, totalQuestions - finalScore);
      saveStats({
        correctAnswers: finalScore,
        wrongAnswers: wrongCount,
        quizAttempts: totalQuestions,
        totalMovesEarned: finalScore,
      });
    }

    // fade out the overlay, then unmount it
    setOverlayVisible(false);
    setTimeout(() => setShowQuizOverlay(false), 300);
    // Add moves to the existing scene instead of reloading
    if (gameRef.current) {
      const scene = gameRef.current.scene.getScene(
        'MazeScene',
      ) as Phaser.Scene & {
        addMoreMovesToScene?: (n: number) => void;
        events?: Phaser.Events.EventEmitter;
      };
      if (scene && scene.addMoreMovesToScene) {
        scene.addMoreMovesToScene(finalScore);
      }
    }
  };

  const handleNoMoves = () => {
    setShowQuizOverlay(true);
    // mount then fade in
    setTimeout(() => setOverlayVisible(true), 20);
  };

  const handleWin = () => {
    const nextUnlockedLessons = Math.min(totalLessons, lessonNumber + 1);
    saveStats({ unlockedLessons: nextUnlockedLessons, completed: true });

    setGameWon(true);
  };

  // Calculate scale to fit content to screen
  useEffect(() => {
    const calculateScale = () => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      const isPortraitPhone = windowWidth <= 768 && windowHeight > windowWidth;

      setIsMobilePortrait(isPortraitPhone);

      const baseWidth = isPortraitPhone ? mobileWidth : desktopWidth;
      const baseHeight = isPortraitPhone ? mobileHeight : desktopHeight;

      const scaleByWidth = windowWidth / baseWidth;
      const scaleByHeight = windowHeight / baseHeight;

      const newScale = isPortraitPhone
        ? scaleByWidth
        : Math.min(scaleByWidth, scaleByHeight);
      const finalScale = Math.max(newScale, 0.5);
      setScale(finalScale);
      // On phones, stretch the box to at least the screen height so the stats footer sits at the bottom.
      setMinBoxHeight(isPortraitPhone ? Math.ceil(windowHeight / finalScale) : 0);
    };

    calculateScale();
    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
  }, [desktopHeight, mobileHeight]);

  // Initialize the Phaser game on mount so the maze is visible behind the quiz.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: 504,
      height: mobileHeight,
      backgroundColor: '#228B22',
      scene: MazeScene,
      parent: 'game',
      physics: { default: 'arcade', arcade: { debug: false } },
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;
    // Set initial registry values and callbacks
    game.registry.set('maxMoves', maxMoves);
    game.registry.set('onNoMoves', handleNoMoves);
    game.registry.set('onWin', handleWin);
    game.registry.set('themeColor', themeColor);
    if (mazeTheme) game.registry.set('mazeTheme', mazeTheme);

    // When the scene has been created, show the quiz overlay after 0.5s
    // so the maze is visible briefly before the quiz fades in.
    const tryShowOverlay = () => {
      // Wait 500ms showing the maze, then mount the overlay and fade it in
      setTimeout(() => {
        setShowQuizOverlay(true);
        // next tick: trigger CSS fade-in
        setTimeout(() => setOverlayVisible(true), 20);
      }, 500);
    };

    // If the scene is available, listen for its 'create' event; otherwise fall back to a short delay.
    try {
      const scene = game.scene.getScene('MazeScene') as Phaser.Scene & {
        events?: Phaser.Events.EventEmitter;
      };
      if (scene && scene.events && typeof scene.events.once === 'function') {
        (scene.events as Phaser.Events.EventEmitter).once(
          'create',
          tryShowOverlay,
        );
      } else {
        tryShowOverlay();
      }
    } catch {
      tryShowOverlay();
    }

    return () => {
      // Clean up game on unmount or when the component is torn down
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new theme from the 🎲 button: the scene redraws itself when this registry value changes.
  useEffect(() => {
    if (gameRef.current && mazeTheme) gameRef.current.registry.set('mazeTheme', mazeTheme);
  }, [mazeTheme]);

  // Keep registry's maxMoves in sync when it changes (useful if scene reads it).
  useEffect(() => {
    if (gameRef.current) {
      try {
        gameRef.current.registry.set('maxMoves', maxMoves);
      } catch {
        // ignore
      }
    }
  }, [maxMoves]);

  // The game is laid out at a fixed size and scaled to fit the screen. The scaled box is
  // wrapped in a "sizer" with its on-screen size, so it sits flush at the top on phones and
  // the page only scrolls as far as there is content.
  const boxWidth = isMobilePortrait ? mobileWidth : desktopWidth;
  const boxHeight = isMobilePortrait ? Math.max(mobileHeight, minBoxHeight) : desktopHeight;
  const screenStyle: CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: isMobilePortrait ? 'flex-start' : 'center',
    width: '100%',
    minHeight: '100dvh',
    overflow: 'hidden',
    background: backgroundGradient,
  };
  const sizerStyle: CSSProperties = {
    width: `${boxWidth * scale}px`,
    height: `${boxHeight * scale}px`,
    flexShrink: 0,
  };
  const scaledBoxStyle: CSSProperties = {
    transform: `scale(${scale})`,
    transformOrigin: 'top left',
    display: 'flex',
    flexDirection: 'column',
    width: `${boxWidth}px`,
    height: `${boxHeight}px`,
  };

  if (gameWon && showWinScreen) {
    return (
      <div style={screenStyle}>
        <UnlockToast />
        <div style={sizerStyle}>
        <div style={scaledBoxStyle}>
          <MazeHeader score={score} title={lessonTitle} scale={scale} backHref={backHref} game={gameMode} />
        {isTemporary && <TemporaryNotice />}
          <div
            style={{
              flex: 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '20px',
              flexDirection: 'column',
              background: backgroundGradient,
            }}
          >
            <div
              style={{
                textAlign: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.98)',
                padding: '50px 40px',
                borderRadius: '20px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
                border: `3px solid ${themeColor}`,
                maxWidth: '500px',
              }}
            >
              <h1
                style={{
                  fontSize: '48px',
                  color: themeColor,
                  margin: '0 0 20px 0',
                }}
              >
                🎉 Congratulations! 🎉
              </h1>
              <p style={{ fontSize: '20px', color: '#333', margin: '10px 0' }}>
                {gameMode === 'casino'
                  ? 'You successfully completed the lesson!'
                  : 'You successfully completed the maze!'}
              </p>
              <p
                style={{
                  fontSize: '16px',
                  color: '#666',
                  margin: '20px 0 30px 0',
                }}
              >
                Great job navigating through the challenges. You&apos;re making
                excellent progress in mastering English!
              </p>
              <Link
                href={returnHref}
                style={{
                  display: 'inline-block',
                  padding: '15px 40px',
                  backgroundColor: themeColor,
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  fontSize: '18px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                }}
                onMouseEnter={(e: MouseEvent<HTMLAnchorElement>) => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.backgroundColor = themeColorDark;
                  el.style.transform = 'translateY(-2px)';
                  el.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.3)';
                }}
                onMouseLeave={(e: MouseEvent<HTMLAnchorElement>) => {
                  const el = e.currentTarget as HTMLAnchorElement;
                  el.style.backgroundColor = themeColor;
                  el.style.transform = 'translateY(0)';
                  el.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
                }}
              >
                {returnLabel}
              </Link>
            </div>
          </div>
          <GameStatsFooter game={gameMode} totalLessons={totalLessons} sticky={false} />
        </div>
        </div>
      </div>
    );
  }

  return (
    <div style={screenStyle}>
      <div style={sizerStyle}>
      <div style={{ ...scaledBoxStyle, position: 'relative' }}>
        <MazeHeader score={score} title={lessonTitle} scale={scale} backHref={backHref} game={gameMode} />
        {isTemporary && <TemporaryNotice />}

        <div style={{ flex: 1, position: 'relative' }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ position: 'relative' }}>
              <div id="game"></div>
              {mazeControl && !gameWon && (
                <div style={{ position: 'absolute', top: '4px', right: '4px', zIndex: 900 }}>
                  {mazeControl}
                </div>
              )}
            </div>
          </div>

          {gameWon && !showWinScreen && (
            <div
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                zIndex: 1100,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '10px',
              }}
            >
              <span
                style={{
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '14px',
                  textShadow: '0 2px 6px rgba(0, 0, 0, 0.5)',
                }}
              >
                Lesson complete!
              </span>
              <Link
                href={returnHref}
                style={{
                  display: 'inline-block',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  backgroundColor: themeColor,
                  color: '#fff',
                  textDecoration: 'none',
                  fontWeight: '700',
                  fontSize: '14px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                }}
              >
                {returnLabel}
              </Link>
            </div>
          )}

          {/* Quiz Overlay */}
          {showQuizOverlay && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.4)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 1000,
                padding: '20px',
                backdropFilter: 'blur(4px)',
                // Fade via opacity transition controlled by overlayVisible
                opacity: overlayVisible ? 1 : 0,
                transition: 'opacity 300ms ease',
                pointerEvents: overlayVisible ? 'auto' : 'none',
              }}
            >
              <div
                style={{
                  backgroundColor: 'white',
                  padding: '35px',
                  borderRadius: '16px',
                  width: '100%',
                  maxWidth: '520px',
                  minWidth: '0',
                  maxHeight: '85vh',
                  overflowY: 'auto',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
                  border: `3px solid ${themeColor}`,
                  boxSizing: 'border-box',
                }}
              >
                <Quiz
                  onComplete={handleQuizComplete}
                  primaryColor={themeColor}
                  round={roundsDone + 1}
                />
              </div>
            </div>
          )}
        </div>
        <GameStatsFooter game={gameMode} totalLessons={totalLessons} sticky={false} />
      </div>
      </div>
    </div>
  );
};

export default dynamic(() => Promise.resolve(MazePageComponent), {
  ssr: false,
});
