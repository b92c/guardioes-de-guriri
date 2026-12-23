import { useGameStore } from '../store/gameStore';

export function DialogueBox() {
  const dialogue = useGameStore((s) => s.dialogue);
  const setDialogue = useGameStore((s) => s.setDialogue);

  if (!dialogue) return null;

  return (
    <div className="stardew-panel dialogue-footer" role="region" aria-live="polite">
      <div style={{ flex: 1 }}>
        <strong style={{ display: 'block', marginBottom: '0.2rem', color: '#734222' }}>{dialogue.speaker}</strong>
        <p style={{ margin: 0 }}>{dialogue.text}</p>
      </div>
      <button type="button" className="stardew-btn" onClick={() => setDialogue(null)}>
        Ok
      </button>
    </div>
  );
}
