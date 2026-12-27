import { useEffect, useState } from 'react';
import { api } from './services/api';
import { useGameStore } from './store/gameStore';
import { AuthScreen } from './components/AuthScreen';
import { AnimPreview } from './components/AnimPreview';
import { PhaserGame } from './game/PhaserGame';
import { HudOverlay } from './components/HudOverlay';
import { MuralDialog } from './components/MuralDialog';
import { DiaryDialog } from './components/DiaryDialog';
import { MapDialog } from './components/MapDialog';
import { DialogueBox } from './components/DialogueBox';

function MainApp() {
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

  return (
    <div className={largeText ? 'large-text' : ''} style={{ width: '100%', height: '100%' }}>
      {!user ? (
        <AuthScreen checkingSession={checkingSession} />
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

export function App() {
  const isAnimPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'anim';

  if (isAnimPreview) {
    return <AnimPreview />;
  }

  return <MainApp />;
}
