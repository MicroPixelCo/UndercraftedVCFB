import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Button } from './Button';
import { World } from '../types/database';
import { Play, Trash2, Plus } from 'lucide-react';
import { SurvivalGame } from './SurvivalGame';

interface SingleplayerProps {
  onClose: () => void;
}

export function Singleplayer({ onClose }: SingleplayerProps) {
  const { user, profile } = useAuth();
  const [worlds, setWorlds] = useState<World[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newWorldName, setNewWorldName] = useState('');
  const [error, setError] = useState('');
  const [playingWorld, setPlayingWorld] = useState<World | null>(null);

  useEffect(() => {
    if (user) {
      fetchWorlds();
    }
  }, [user]);

  const fetchWorlds = async () => {
    if (!user) return;

    setLoading(true);
    const { data } = await supabase
      .from('worlds')
      .select('*')
      .eq('user_id', user.id)
      .order('last_played', { ascending: false });

    if (data) {
      setWorlds(data);
    }
    setLoading(false);
  };

  const generateSeed = () => {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  };

  const handleCreateWorld = async () => {
    if (!user || !profile) return;

    if (!newWorldName.trim()) {
      setError('World name is required');
      return;
    }

    setError('');

    const seed = generateSeed();
    const worldData = {
      seed,
      chunks: {},
      player: {
        x: 0,
        y: 64,
        z: 0,
        inventory: [],
      },
    };

    const { data, error: insertError } = await supabase
      .from('worlds')
      .insert({
        user_id: user.id,
        name: newWorldName.trim(),
        seed,
        world_data: worldData,
      })
      .select()
      .single();

    if (insertError) {
      setError('Failed to create world');
      return;
    }

    if (data) {
      setWorlds(prev => [data, ...prev]);
      setShowCreate(false);
      setNewWorldName('');
    }
  };

  const handleDeleteWorld = async (worldId: string) => {
    const { error: deleteError } = await supabase
      .from('worlds')
      .delete()
      .eq('id', worldId);

    if (!deleteError) {
      setWorlds(prev => prev.filter(w => w.id !== worldId));
    }
  };

  const handlePlayWorld = async (world: World) => {
    await supabase
      .from('worlds')
      .update({ last_played: new Date().toISOString() })
      .eq('id', world.id);

    setPlayingWorld(world);
  };

  if (playingWorld) {
    return <SurvivalGame world={playingWorld} onClose={() => setPlayingWorld(null)} />;
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div
        className="bg-stone-800 border-4 border-b-8 border-stone-600 rounded-none w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
        style={{ imageRendering: 'pixelated' }}
      >
        <div className="p-6 border-b-4 border-stone-600 flex items-center justify-between">
          <h2
            className="text-2xl font-bold text-stone-100"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Singleplayer
          </h2>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Back
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div
              className="text-center text-stone-400 py-8"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Loading worlds...
            </div>
          ) : showCreate ? (
            <div className="space-y-4">
              <div>
                <label
                  className="block text-stone-300 mb-2 text-sm"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  World Name
                </label>
                <input
                  type="text"
                  value={newWorldName}
                  onChange={(e) => setNewWorldName(e.target.value)}
                  className="w-full px-4 py-3 bg-stone-900 border-2 border-stone-600 text-stone-100 focus:border-amber-500 outline-none"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
                  placeholder="My World"
                  maxLength={32}
                />
              </div>

              {error && (
                <div
                  className="text-red-400 text-sm"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {error}
                </div>
              )}

              <div className="flex gap-4">
                <Button variant="secondary" fullWidth onClick={() => { setShowCreate(false); setError(''); setNewWorldName(''); }}>
                  Cancel
                </Button>
                <Button variant="success" fullWidth onClick={handleCreateWorld}>
                  Create
                </Button>
              </div>
            </div>
          ) : worlds.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <p
                className="text-stone-400"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
              >
                No worlds yet. Create one to start playing!
              </p>
              <Button onClick={() => setShowCreate(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create New World
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-end mb-4">
                <Button size="sm" onClick={() => setShowCreate(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  New World
                </Button>
              </div>

              {worlds.map((world) => (
                <div
                  key={world.id}
                  className="bg-stone-900 border-2 border-stone-600 p-4 flex items-center justify-between hover:border-stone-500 transition-colors"
                >
                  <div className="flex-1">
                    <h3
                      className="text-stone-100 mb-1"
                      style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '14px' }}
                    >
                      {world.name}
                    </h3>
                    <p
                      className="text-stone-500"
                      style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                    >
                      Seed: {world.seed}
                    </p>
                    <p
                      className="text-stone-600"
                      style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                    >
                      Last played: {new Date(world.last_played).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => handlePlayWorld(world)}>
                      <Play className="w-4 h-4 mr-2" />
                      Play
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteWorld(world.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
