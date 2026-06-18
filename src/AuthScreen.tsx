import { useState } from 'react';
import { motion } from 'motion/react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { signin, signup, setToken, type AuthResult } from './api';

interface AuthScreenProps {
  onAuth: (result: AuthResult) => void;
  onGuest: () => void;
}

// Sign-in / sign-up screen with a guest-mode option, shown before the game starts.
// Input: onAuth (called with AuthResult after a successful login/register),
//        onGuest (called to start playing without an account).
// Output: JSX auth panel.
export default function AuthScreen({ onAuth, onGuest }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Submits the form, calling signin or signup per the current mode.
  // Input: form submit event. Output: none (saves token + calls onAuth on success).
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = mode === 'signin'
        ? await signin(username, password)
        : await signup(username, password);
      setToken(result.token);
      onAuth(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '發生錯誤');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400 p-8"
      >
        <h1 className="text-3xl text-center mb-2 text-amber-900">🏴‍☠️ Treasure Hunt</h1>
        <p className="text-center text-amber-700 text-sm mb-6">登入以記錄你的分數</p>

        <div className="flex mb-6 rounded-lg overflow-hidden border border-amber-300">
          <button
            type="button"
            onClick={() => { setMode('signin'); setError(''); }}
            className={`flex-1 py-2 text-sm ${mode === 'signin' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'}`}
          >
            登入
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); }}
            className={`flex-1 py-2 text-sm ${mode === 'signup' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'}`}
          >
            註冊
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="username" className="text-amber-800">帳號</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="password" className="text-amber-800">密碼</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white"
          >
            {loading ? '處理中…' : mode === 'signin' ? '登入' : '註冊'}
          </Button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onGuest}
            className="text-amber-600 text-sm underline hover:text-amber-800"
          >
            以訪客身分遊玩（不記錄分數）
          </button>
        </div>
      </motion.div>
    </div>
  );
}
