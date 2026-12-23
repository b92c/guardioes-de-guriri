import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GuririScene } from './scenes/GuririScene';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 960,
      height: 540,
      pixelArt: false,
      antialias: true,
      roundPixels: true,
      backgroundColor: '#126B82',
      scale: {
        mode: Phaser.Scale.ENVELOP,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [BootScene, GuririScene],
    });

    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={containerRef} className="phaser-root" aria-label="Mapa interativo em HD da Ilha de Guriri" />;
}
