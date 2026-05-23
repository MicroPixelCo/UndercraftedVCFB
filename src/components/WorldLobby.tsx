import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './Button';

interface WorldRendererProps {
  onSettingsClick: () => void;
  onSingleplayerClick: () => void;
}

interface TerrainPoint {
  x: number;
  z: number;
  height: number;
}

export function WorldLobby({ onSettingsClick, onSingleplayerClick }: WorldRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const cameraAngleRef = useRef(0);
  const cameraHeightRef = useRef(150);
  const cameraDistanceRef = useRef(300);
  const { profile, signOut } = useAuth();
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const terrain: TerrainPoint[] = [];
    const terrainSize = 400;
    const gridSpacing = 8;

    for (let x = -terrainSize; x <= terrainSize; x += gridSpacing) {
      for (let z = -terrainSize; z <= terrainSize; z += gridSpacing) {
        const noiseScale1 = 0.008;
        const noiseScale2 = 0.02;
        const noiseScale3 = 0.04;

        const height1 = Math.sin(x * noiseScale1) * Math.cos(z * noiseScale1) * 30;
        const height2 = Math.sin(x * noiseScale2 + 1) * Math.cos(z * noiseScale2 + 1) * 15;
        const height3 = Math.sin(x * noiseScale3 + 2) * Math.cos(z * noiseScale3 + 2) * 8;

        const rawHeight = height1 + height2 + height3;

        const distFromCenter = Math.sqrt(x * x + z * z);
        const edgeFade = Math.max(0, 1 - distFromCenter / terrainSize);

        terrain.push({
          x,
          z,
          height: rawHeight * edgeFade + 20 * (1 - edgeFade)
        });
      }
    }

    const mountainPositions = [
      { x: -200, z: -150, radius: 80, height: 60 },
      { x: 180, z: -200, radius: 70, height: 50 },
      { x: 250, z: 100, radius: 90, height: 70 },
      { x: -180, z: 200, radius: 75, height: 55 },
      { x: 50, z: -250, radius: 65, height: 45 },
    ];

    mountainPositions.forEach(mountain => {
      for (let dx = -mountain.radius; dx <= mountain.radius; dx += gridSpacing) {
        for (let dz = -mountain.radius; dz <= mountain.radius; dz += gridSpacing) {
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist <= mountain.radius) {
            const targetX = mountain.x + dx;
            const targetZ = mountain.z + dz;

            const mountainHeight = Math.cos((dist / mountain.radius) * Math.PI * 0.5) * mountain.height;

            const point = terrain.find(p =>
              Math.abs(p.x - targetX) < gridSpacing / 2 &&
              Math.abs(p.z - targetZ) < gridSpacing / 2
            );

            if (point) {
              point.height += Math.max(0, mountainHeight);
            }
          }
        }
      }
    });

    const camera = {
      x: 0,
      y: cameraHeightRef.current,
      z: cameraDistanceRef.current,
      targetY: cameraHeightRef.current,
    };

    const projectPoint = (x: number, y: number, z: number) => {
      const angle = cameraAngleRef.current;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const rotatedX = x * cosA - z * sinA;
      const rotatedZ = x * sinA + z * cosA;

      const relativeZ = rotatedZ - camera.z;
      const scale = 400 / (relativeZ + 400);

      return {
        x: canvas.width / 2 + rotatedX * scale,
        y: canvas.height / 2 - (y - camera.y) * scale,
        scale,
        depth: rotatedZ
      };
    };

    const getColor = (height: number, depth: number) => {
      const normalizedHeight = (height + 40) / 100;

      let r, g, b;
      if (normalizedHeight < 0.3) {
        r = 76 + normalizedHeight * 50;
        g = 175 + normalizedHeight * 30;
        b = 80 + normalizedHeight * 20;
      } else if (normalizedHeight < 0.6) {
        r = 86 + normalizedHeight * 80;
        g = 156 + normalizedHeight * 40;
        b = 66 + normalizedHeight * 30;
      } else {
        r = 120 + normalizedHeight * 60;
        g = 140 + normalizedHeight * 50;
        b = 100 + normalizedHeight * 40;
      }

      const fogFactor = Math.max(0, Math.min(1, 1 - depth / 600));
      r = Math.floor(r * fogFactor + 40 * (1 - fogFactor));
      g = Math.floor(g * fogFactor + 50 * (1 - fogFactor));
      b = Math.floor(b * fogFactor + 60 * (1 - fogFactor));

      return `rgb(${r}, ${g}, ${b})`;
    };

    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, '#1a1a2e');
    skyGradient.addColorStop(0.3, '#16213e');
    skyGradient.addColorStop(0.6, '#0f3460');
    skyGradient.addColorStop(1, '#1a1a2e');

    const draw = () => {
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < 100; i++) {
        const starX = (i * 137 + Math.sin(i) * 100) % canvas.width;
        const starY = (i * 97 + Math.cos(i) * 50) % (canvas.height * 0.5);
        const starSize = (Math.sin(Date.now() * 0.001 + i) + 1) * 1.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.sin(Date.now() * 0.002 + i) * 0.2})`;
        ctx.fillRect(starX, starY, starSize, starSize);
      }

      const sortedTerrain = [...terrain].sort((a, b) => {
        const projA = projectPoint(a.x, a.height, a.z);
        const projB = projectPoint(b.x, b.height, b.z);
        return projB.depth - projA.depth;
      });

      sortedTerrain.forEach((point) => {
        const proj = projectPoint(point.x, point.height, point.z);
        if (proj.depth < -380) return;

        const color = getColor(point.height, proj.depth);
        ctx.fillStyle = color;

        const size = Math.max(2, 6 * proj.scale);
        ctx.fillRect(proj.x - size / 2, proj.y - size / 2, size, size);
      });

      cameraAngleRef.current += 0.002;

      const targetHeight = 150 + Math.sin(Date.now() * 0.0005) * 30;
      cameraHeightRef.current += (targetHeight - cameraHeightRef.current) * 0.02;

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0" />

      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <h1
          className="text-6xl font-bold text-stone-100 mb-2 tracking-wider"
          style={{
            fontFamily: "'Press Start 2P', monospace",
            textShadow: '4px 4px 0 #1a1a2e, 8px 8px 0 rgba(0,0,0,0.3)',
            letterSpacing: '0.1em'
          }}
        >
          UNDERCRAFTED
        </h1>
        <p
          className="text-xl text-amber-400 mb-8"
          style={{
            fontFamily: "'Press Start 2P', monospace",
            textShadow: '2px 2px 0 #1a1a2e'
          }}
        >
          V1.0.3
        </p>

        <div className="flex flex-col gap-4 pointer-events-auto" style={{ minWidth: '280px' }}>
          <Button
            size="lg"
            fullWidth
            onMouseEnter={() => setHoveredButton('singleplayer')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={onSingleplayerClick}
          >
            Singleplayer
          </Button>
          <Button
            size="lg"
            fullWidth
            variant="secondary"
            onMouseEnter={() => setHoveredButton('settings')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={onSettingsClick}
          >
            Settings
          </Button>
        </div>

        <div className="absolute bottom-6 left-6 flex items-center gap-4 pointer-events-auto">
          <div
            className="text-stone-400"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
          >
            Playing as: {profile?.nickname || 'Guest'}
          </div>
          <Button size="sm" variant="danger" onClick={signOut}>
            Logout
          </Button>
        </div>

        <div
          className="absolute bottom-6 right-6 text-stone-500"
          style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
        >
          © 2026 MicroPixelCo. All rights reserved.
        </div>
      </div>
    </div>
  );
}
