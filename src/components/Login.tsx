import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './Button';

export function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { signUp, signIn } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!nickname.trim()) {
          setError('Nickname is required');
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, nickname.trim());
        if (error) setError(error.message);
      } else {
        const { error } = await signIn(email, password);
        if (error) setError(error.message);
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6">
      <div className="bg-stone-800/90 border-4 border-b-8 border-stone-600 rounded-none p-8 shadow-2xl">
        <h2 className="text-3xl font-bold text-center mb-6 text-stone-100" style={{ fontFamily: "'Press Start 2P', monospace" }}>
          {isRegister ? 'Create Account' : 'Login'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-stone-300 mb-2 text-sm" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                Nickname
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-4 py-3 bg-stone-900 border-2 border-stone-600 text-stone-100 focus:border-amber-500 outline-none transition-colors"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
                placeholder="YourName"
                required={isRegister}
              />
            </div>
          )}

          <div>
            <label className="block text-stone-300 mb-2 text-sm" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-stone-900 border-2 border-stone-600 text-stone-100 focus:border-amber-500 outline-none transition-colors"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
              placeholder="email@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-stone-300 mb-2 text-sm" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-stone-900 border-2 border-stone-600 text-stone-100 focus:border-amber-500 outline-none transition-colors"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
              placeholder="********"
              required
              minLength={6}
            />
          </div>

          {error && (
            <div className="text-red-400 text-sm text-center" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              {error}
            </div>
          )}

          <Button type="submit" disabled={loading} fullWidth>
            {loading ? 'Loading...' : isRegister ? 'Register' : 'Login'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsRegister(!isRegister)}
            className="text-amber-500 hover:text-amber-400 transition-colors text-sm"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
          </button>
        </div>
      </div>
    </div>
  );
}
