import { useEffect, useRef } from 'react';
import { MURALS, QUESTS, TRASH_LABELS, type TrashType } from '@guriri/shared';
import { useGameStore } from '../store/gameStore';

export function DiaryDialog() {
  const diaryOpen = useGameStore((s) => s.diaryOpen);
  const setDiaryOpen = useGameStore((s) => s.setDiaryOpen);
  const save = useGameStore((s) => s.save);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (diaryOpen && !dialog.open) dialog.showModal();
    else if (!diaryOpen && dialog.open) dialog.close();
  }, [diaryOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="diary-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        setDiaryOpen(false);
      }}
    >
      {save && (
        <div className="stardew-panel" style={{ padding: '1.25rem', maxHeight: '85vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h1 id="diary-title" style={{ margin: 0, fontSize: '1.35rem' }}>
              Diário de Guriri
            </h1>
            <form method="dialog">
              <button type="submit" className="stardew-btn stardew-btn-secondary">
                Fechar
              </button>
            </form>
          </div>

          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.4rem' }}>Quests da Ilha</h2>
          <ul style={{ paddingLeft: '1.2rem', marginTop: 0 }}>
            {QUESTS.map((q) => {
              const done = save.questsCompleted.includes(q.id);
              return (
                <li key={q.id} style={{ marginBottom: '0.45rem' }}>
                  <strong>
                    {done ? '✅' : '🧭'} {q.title}
                  </strong>{' '}
                  <span style={{ fontSize: '0.85rem' }}>({q.type})</span> — {q.description}
                </li>
              );
            })}
          </ul>

          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.4rem' }}>Murais Descobertos ({save.quizzesCompleted.length}/{MURALS.length})</h2>
          <ul style={{ paddingLeft: '1.2rem', marginTop: 0 }}>
            {MURALS.map((m) => (
              <li key={m.id}>
                {save.quizzesCompleted.includes(m.id) ? '📖' : '🔒'} {m.title}
              </li>
            ))}
          </ul>

          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.4rem' }}>Limpeza da Praia</h2>
          <ul style={{ paddingLeft: '1.2rem', marginTop: 0 }}>
            {(Object.keys(TRASH_LABELS) as TrashType[]).map((type) => (
              <li key={type}>
                {TRASH_LABELS[type]}: <strong>{save.cleanupStats[type] ?? 0}</strong>
              </li>
            ))}
          </ul>

          {save.rareItems.length > 0 && (
            <>
              <h2 style={{ fontSize: '1.05rem', marginBottom: '0.4rem' }}>Itens Raros</h2>
              <p style={{ margin: 0 }}>🏅 {save.rareItems.join(', ')}</p>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
