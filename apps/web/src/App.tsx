import { useEffect, useState } from 'react';
import { api } from './services/api';
import { useGameStore } from './store/gameStore';
import { AuthScreen } from './components/AuthScreen';
import { PhaserGame } from './game/PhaserGame';
import { HudOverlay } from './components/HudOverlay';
import { MuralDialog } from './components/MuralDialog';
import { DiaryDialog } from './components/DiaryDialog';
import { MapDialog } from './components/MapDialog';
import { DialogueBox } from './components/DialogueBox';

export function App() {
  const user = useGameStore((s) => s.user);
  const largeText = useGameStore((s) => s.largeText);
  const setAuth = useGameStore((s) => s.setAuth);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    api
      .me()
      .then((res) => setAuth(res.user, res.save))
      .catch(() => undefined)
      .finally(() => setCheckingSession(false));
  }, [setAuth]);

  if (checkingSession) {
    return (
      <main className="auth-wrapper">
        <div className="stardew-panel" style={{ padding: '1.5rem', fontWeight: 700 }}>
          Carregando Guardiões de Guriri...
        </div>
      </main>
    );
  }

  return (
    <div className={largeText ? 'large-text' : ''} style={{ width: '100%', height: '100%' }}>
      {!user ? (
        <AuthScreen />
      ) : (
        <main className="game-shell">
          <PhaserGame />
          <HudOverlay />
          <DialogueBox />
          <MuralDialog />
          <DiaryDialog />
          <MapDialog />
        </main>
      )}
    </div>
  );
}
