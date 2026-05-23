import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './Button';

interface SettingsProps {
  onClose: () => void;
}

export function Settings({ onClose }: SettingsProps) {
  const { settings, updateSettings } = useAuth();
  const [localSettings, setLocalSettings] = useState({
    render_distance: 8,
    mouse_sensitivity: 0.5,
    sound_volume: 1.0,
    music_volume: 0.7,
    vsync: true,
    fullscreen: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setLocalSettings({
        render_distance: settings.render_distance,
        mouse_sensitivity: settings.mouse_sensitivity,
        sound_volume: settings.sound_volume,
        music_volume: settings.music_volume,
        vsync: settings.vsync,
        fullscreen: settings.fullscreen,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    await updateSettings(localSettings);
    setSaving(false);
    onClose();
  };

  const updateSetting = <K extends keyof typeof localSettings>(key: K, value: typeof localSettings[K]) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div
        className="bg-stone-800 border-4 border-b-8 border-stone-600 rounded-none w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{ imageRendering: 'pixelated' }}
      >
        <div className="p-6 border-b-4 border-stone-600">
          <h2
            className="text-2xl font-bold text-stone-100"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Settings
          </h2>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label
              className="block text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Render Distance: {localSettings.render_distance}
            </label>
            <input
              type="range"
              min="2"
              max="16"
              step="2"
              value={localSettings.render_distance}
              onChange={(e) => updateSetting('render_distance', parseInt(e.target.value))}
              className="w-full h-3 bg-stone-700 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <label
              className="block text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Mouse Sensitivity: {localSettings.mouse_sensitivity.toFixed(1)}
            </label>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.1"
              value={localSettings.mouse_sensitivity}
              onChange={(e) => updateSetting('mouse_sensitivity', parseFloat(e.target.value))}
              className="w-full h-3 bg-stone-700 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <label
              className="block text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Sound Volume: {Math.round(localSettings.sound_volume * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={localSettings.sound_volume}
              onChange={(e) => updateSetting('sound_volume', parseFloat(e.target.value))}
              className="w-full h-3 bg-stone-700 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <label
              className="block text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Music Volume: {Math.round(localSettings.music_volume * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={localSettings.music_volume}
              onChange={(e) => updateSetting('music_volume', parseFloat(e.target.value))}
              className="w-full h-3 bg-stone-700 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between">
            <label
              className="text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              VSync
            </label>
            <button
              onClick={() => updateSetting('vsync', !localSettings.vsync)}
              className={`w-14 h-8 border-2 transition-colors ${
                localSettings.vsync
                  ? 'bg-emerald-500 border-emerald-600'
                  : 'bg-stone-700 border-stone-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-stone-200 transition-transform ${
                  localSettings.vsync ? 'translate-x-7' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <label
              className="text-stone-300 text-sm"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Fullscreen
            </label>
            <button
              onClick={() => updateSetting('fullscreen', !localSettings.fullscreen)}
              className={`w-14 h-8 border-2 transition-colors ${
                localSettings.fullscreen
                  ? 'bg-emerald-500 border-emerald-600'
                  : 'bg-stone-700 border-stone-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-stone-200 transition-transform ${
                  localSettings.fullscreen ? 'translate-x-7' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-6 border-t-4 border-stone-600 flex gap-4">
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button variant="success" fullWidth onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  );
}
}