import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Button } from './components/ui/button';
import closedChest from './assets/treasure_closed.png';
import treasureChest from './assets/treasure_opened.png';
import skeletonChest from './assets/treasure_opened_skeleton.png';
import chestOpenSound from './audios/chest_open.mp3';
import evilLaughSound from './audios/chest_open_with_evil_laugh.mp3';
import keyCursor from './assets/key.png';
import AuthScreen from './AuthScreen';
import { fetchMe, saveScore, logout as apiLogout, type AuthResult } from './api';

interface Box {
  id: number;
  isOpen: boolean;
  hasTreasure: boolean;
}

export default function App() {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [score, setScore] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);

  // Auth/session state. username === null && !isGuest -> show the AuthScreen gate.
  const [username, setUsername] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const initializeGame = () => {
    // Randomly assign treasure to one box
    const treasureBoxIndex = Math.floor(Math.random() * 3);
    const newBoxes: Box[] = Array.from({ length: 3 }, (_, index) => ({
      id: index,
      isOpen: false,
      hasTreasure: index === treasureBoxIndex,
    }));

    setBoxes(newBoxes);
    setScore(0);
    setGameEnded(false);
  };

  // On mount, restore any saved login (validate token) before showing the game.
  // Input: none. Output: none (sets username/best then flips authChecked).
  useEffect(() => {
    initializeGame();
    fetchMe()
      .then((me) => {
        if (me) {
          setUsername(me.username);
          setBest(me.best);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  // When a logged-in (non-guest) game ends, persist the final score and refresh best.
  // Input: none (reads gameEnded/score/username/isGuest). Output: none.
  useEffect(() => {
    if (gameEnded && username && !isGuest) {
      saveScore(score)
        .then((summary) => setBest(summary.best))
        .catch(() => {});
    }
  }, [gameEnded]);

  // Plays a sound effect from the given audio source. Input: audioSrc (string asset URL). Output: none.
  const playSound = (audioSrc: string) => {
    const audio = new Audio(audioSrc);
    audio.play().catch(() => {});
  };

  const openBox = (boxId: number) => {
    if (gameEnded) return;

    setBoxes(prevBoxes => {
      const updatedBoxes = prevBoxes.map(box => {
        if (box.id === boxId && !box.isOpen) {
          const newScore = box.hasTreasure ? score + 100 : score - 50;
          setScore(newScore);
          // Treasure chest -> normal open sound; skeleton chest -> evil laugh sound
          playSound(box.hasTreasure ? chestOpenSound : evilLaughSound);
          return { ...box, isOpen: true };
        }
        return box;
      });

      // Check if treasure is found or all boxes are opened
      const treasureFound = updatedBoxes.some(box => box.isOpen && box.hasTreasure);
      const allOpened = updatedBoxes.every(box => box.isOpen);
      if (treasureFound || allOpened) {
        setGameEnded(true);
      }

      return updatedBoxes;
    });
  };

  const resetGame = () => {
    initializeGame();
  };

  // Handles a successful login/register: store identity and start a fresh game.
  // Input: result (AuthResult from the AuthScreen). Output: none.
  const handleAuth = (result: AuthResult) => {
    setUsername(result.username);
    setBest(result.best);
    setIsGuest(false);
    initializeGame();
  };

  // Logs out / leaves guest mode and returns to the AuthScreen.
  // Input: none. Output: none.
  const handleLogout = async () => {
    if (username) await apiLogout();
    setUsername(null);
    setIsGuest(false);
    setBest(null);
  };

  // Decides the game result from the final score. Input: score (number). Output: {label, emoji, className} for display.
  const getGameResult = (finalScore: number) => {
    if (finalScore > 0) {
      return { label: 'WIN', emoji: '🏆', className: 'text-green-600' };
    }
    if (finalScore < 0) {
      return { label: 'LOSS', emoji: '💀', className: 'text-red-600' };
    }
    return { label: 'TIE', emoji: '🤝', className: 'text-amber-600' };
  };

  // Gate: wait for the token check, then require login or an explicit guest choice.
  if (!authChecked) {
    return <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100" />;
  }
  if (!username && !isGuest) {
    return <AuthScreen onAuth={handleAuth} onGuest={() => setIsGuest(true)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col items-center justify-center p-8">
      {/* Top bar: who is playing + best score + logout/leave */}
      <div className="absolute top-4 right-4 flex items-center gap-3 text-sm">
        <span className="text-amber-800">
          {username ? `👤 ${username}` : '👤 訪客（不記錄分數）'}
        </span>
        {username && best !== null && (
          <span className="text-amber-700">🏅 最佳：${best}</span>
        )}
        <button
          onClick={handleLogout}
          className="text-amber-600 underline hover:text-amber-800"
        >
          {username ? '登出' : '離開訪客'}
        </button>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-4xl mb-4 text-amber-900">🏴‍☠️ Treasure Hunt Game 🏴‍☠️</h1>
        <p className="text-amber-800 mb-4">
          Click on the treasure chests to discover what's inside!
        </p>
        <p className="text-amber-700 text-sm">
          💰 Treasure: +$100 | 💀 Skeleton: -$50
        </p>
      </div>

      <div className="mb-8">
        <div className="text-2xl text-center p-4 bg-amber-200/80 backdrop-blur-sm rounded-lg shadow-lg border-2 border-amber-400">
          <span className="text-amber-900">Current Score: </span>
          <span className={`${score >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${score}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {boxes.map((box) => (
              <motion.div
                key={box.id}
                className="flex flex-col items-center"
                style={{
                  // Closed chest -> key.png cursor (hotspot centered); opened chest -> default cursor
                  cursor: box.isOpen ? 'default' : `url(${keyCursor}) 24 24, pointer`,
                }}
                whileHover={{ scale: box.isOpen ? 1 : 1.05 }}
                whileTap={{ scale: box.isOpen ? 1 : 0.95 }}
                onClick={() => openBox(box.id)}
              >
                <motion.div
                  initial={{ rotateY: 0 }}
                  animate={{
                    rotateY: box.isOpen ? 180 : 0,
                    scale: box.isOpen ? 1.1 : 1
                  }}
                  transition={{
                    duration: 0.6,
                    ease: "easeInOut"
                  }}
                  className="relative"
                >
                  <img
                    src={box.isOpen
                      ? (box.hasTreasure ? treasureChest : skeletonChest)
                      : closedChest
                    }
                    alt={box.isOpen
                      ? (box.hasTreasure ? "Treasure!" : "Skeleton!")
                      : "Treasure Chest"
                    }
                    className="w-48 h-48 object-contain drop-shadow-lg"
                  />

                  {box.isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.5 }}
                      className="absolute -top-8 left-1/2 transform -translate-x-1/2"
                    >
                      {box.hasTreasure ? (
                        <div className="text-2xl animate-bounce">✨💰✨</div>
                      ) : (
                        <div className="text-2xl animate-pulse">💀👻💀</div>
                      )}
                    </motion.div>
                  )}
                </motion.div>

                <div className="mt-4 text-center">
                  {box.isOpen ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.4, duration: 0.3 }}
                      className={`text-lg p-2 rounded-lg ${
                        box.hasTreasure
                          ? 'bg-green-100 text-green-800 border border-green-300'
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}
                    >
                      {box.hasTreasure ? '+$100' : '-$50'}
                    </motion.div>
                  ) : (
                    <div className="text-amber-700 p-2">
                      Click to open!
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
      </div>

      {gameEnded && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="mb-4 p-6 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400">
                <h2 className="text-2xl mb-2 text-amber-900">Game Over!</h2>
                {(() => {
                  const result = getGameResult(score);
                  return (
                    <div className={`text-5xl font-extrabold mb-3 ${result.className}`}>
                      {result.emoji} {result.label}
                    </div>
                  );
                })()}
                <p className="text-lg text-amber-800">
                  Final Score: <span className={`${score >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ${score}
                  </span>
                </p>
                {username && best !== null && (
                  <p className="text-sm text-amber-700 mt-1">🏅 你的最佳分數：${best}</p>
                )}
                <p className="text-sm text-amber-600 mt-2">
                  {boxes.some(box => box.isOpen && box.hasTreasure)
                    ? 'Treasure found! Well done, treasure hunter! 🎉'
                    : 'No treasure found this time! Better luck next time! 💀'}
                </p>
              </div>

              <Button
                onClick={resetGame}
                className="text-lg px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white"
              >
                Play Again
              </Button>
            </motion.div>
          )}
    </div>
  );
}
