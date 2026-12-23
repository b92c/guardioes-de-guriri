import { useEffect, useRef, useState } from 'react';
import { MURALS } from '@guriri/shared';
import { useGameStore } from '../store/gameStore';

export function MuralDialog() {
  const activeMuralId = useGameStore((s) => s.activeMuralId);
  const openMural = useGameStore((s) => s.openMural);
  const completeMuralQuiz = useGameStore((s) => s.completeMuralQuiz);
  const save = useGameStore((s) => s.save);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const mural = MURALS.find((m) => m.id === activeMuralId) ?? null;
  const alreadyCompleted = mural ? save?.quizzesCompleted.includes(mural.id) : false;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mural && !dialog.open) {
      setSelectedAnswers({});
      setFeedback(null);
      dialog.showModal();
    } else if (!mural && dialog.open) {
      dialog.close();
    }
  }, [mural]);

  // Fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  function handleCheckQuiz() {
    if (!mural) return;
    const allAnswered = mural.quiz.every((q) => selectedAnswers[q.id] !== undefined);
    if (!allAnswered) {
      setFeedback('Responda todas as perguntas antes de confirmar!');
      return;
    }

    const allCorrect = mural.quiz.every((q) => selectedAnswers[q.id] === q.correctIndex);
    if (!allCorrect) {
      setFeedback('Quase lá! Leia as dicas do mural acima e tente novamente.');
      return;
    }

    completeMuralQuiz(mural.id);
    setFeedback(`Parabéns! Você acertou tudo (+${mural.xpReward} XP)!`);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="mural-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        openMural(null);
      }}
    >
      {mural && (
        <div className="stardew-panel" style={{ padding: '1.25rem', maxHeight: '85vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#126B82' }}>{mural.areaName}</span>
              <h1 id="mural-title" style={{ margin: '0.2rem 0 0.6rem', fontSize: '1.35rem' }}>
                {mural.title}
              </h1>
            </div>
            <form method="dialog">
              <button type="submit" className="stardew-btn stardew-btn-secondary" aria-label="Fechar mural">
                Fechar
              </button>
            </form>
          </div>

          <p style={{ marginTop: 0 }}>{mural.summary}</p>
          <ul style={{ paddingLeft: '1.2rem' }}>
            {mural.facts.map((fact) => (
              <li key={fact} style={{ marginBottom: '0.35rem' }}>
                {fact}
              </li>
            ))}
          </ul>

          <hr style={{ border: 'none', borderTop: '2px solid #A66838', margin: '1rem 0' }} />

          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem' }}>
            Quiz do Guardião {alreadyCompleted ? '(Concluído!)' : `(+${mural.xpReward} XP)`}
          </h2>

          {mural.quiz.map((q) => (
            <fieldset
              key={q.id}
              style={{
                border: '2px solid #A66838',
                borderRadius: '6px',
                padding: '0.75rem',
                marginBottom: '0.75rem',
                background: '#FFF8EA',
              }}
            >
              <legend style={{ fontWeight: 700, padding: '0 0.35rem' }}>{q.question}</legend>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {q.options.map((opt, idx) => (
                  <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={selectedAnswers[q.id] === idx}
                      onChange={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          {feedback && (
            <p aria-live="polite" style={{ fontWeight: 700, color: '#126B82' }}>
              {feedback}
            </p>
          )}

          {!alreadyCompleted && (
            <button type="button" className="stardew-btn" onClick={handleCheckQuiz}>
              Confirmar Respostas
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
