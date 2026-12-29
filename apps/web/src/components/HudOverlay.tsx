import { computeLevelFromXp } from '@guriri/shared';
import { api } from '../services/api';
import { useGameStore } from '../store/gameStore';

export function HudOverlay() {
  const save = useGameStore((s) => s.save);
  const currentArea = useGameStore((s) => s.currentArea);
  const isNight = useGameStore((s) => s.isNight);
  const largeText = useGameStore((s) => s.largeText);
  const muted = useGameStore((s) => s.muted);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const toast = useGameStore((s) => s.toast);

  const setDiaryOpen = useGameStore((s) => s.setDiaryOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const toggleNight = useGameStore((s) => s.toggleNight);
  const toggleLargeText = useGameStore((s) => s.toggleLargeText);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const toggleReducedMotion = useGameStore((s) => s.toggleReducedMotion);
  const clearAuth = useGameStore((s) => s.clearAuth);
  const setVirtualInput = useGameStore((s) => s.setVirtualInput);

  if (!save) return null;

  const lvlInfo = computeLevelFromXp(save.xp);
  const backpackCount = Object.values(save.backpackItems).reduce((a, b) => a + b, 0);
  const xpProgress = lvlInfo.nextLevelXp
    ? Math.min(100, Math.round((save.xp / lvlInfo.nextLevelXp) * 100))
    : 100;
  const portraitSrc = save.hero === 'noah' ? '/assets/noah_portrait.png' : '/assets/isis_portrait.png';

  async function handleLogout() {
    await api.logout().catch(() => undefined);
    clearAuth();
  }

  return (
    <>
      <div className="hud-top">
        <div className="stardew-panel hud-card">
          <img src={portraitSrc} alt={`Retrato de ${save.displayName}`} width={52} height={52} style={{ borderRadius: '4px' }} />
          <div>
            <div style={{ fontWeight: 800 }}>
              {save.displayName} • Nível {save.level}
            </div>
            <div style={{ fontSize: '0.82rem' }}>{lvlInfo.title}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
              <div className="xp-bar-track" aria-label={`Experiência: ${save.xp} XP`}>
                <div className="xp-bar-fill" style={{ width: `${xpProgress}%` }} />
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{save.xp} XP</span>
            </div>
          </div>
          <div style={{ borderLeft: '2px solid #A66838', paddingLeft: '0.65rem', fontSize: '0.88rem' }}>
            <div>
              🎒 Mochila: <strong>{backpackCount}/{save.backpackCapacity}</strong>
            </div>
            <div>
              📍 <strong>{currentArea}</strong>
            </div>
          </div>
        </div>

        <div className="hud-actions">
          <button type="button" className="stardew-btn" onClick={() => setMapOpen(true)}>
            🗺️ Mapa
          </button>
          <button type="button" className="stardew-btn" onClick={() => setDiaryOpen(true)}>
            Diário
          </button>
          <button type="button" className="stardew-btn stardew-btn-secondary" onClick={toggleNight}>
            {isNight ? '🌙 Noite' : '☀️ Dia'}
          </button>
          <button
            type="button"
            className="stardew-btn stardew-btn-secondary"
            aria-pressed={reducedMotion}
            aria-label={reducedMotion ? 'Movimento reduzido ativado' : 'Reduzir movimento ambiental'}
            title={
              reducedMotion
                ? 'Movimento reduzido ativo (clique para restaurar animações ambientais)'
                : 'Reduzir movimento ambiental (congela água, vento e árvores)'
            }
            onClick={toggleReducedMotion}
          >
            {reducedMotion ? '⏸️ Mov. Reduzido' : '🎞️ Movimento'}
          </button>
          <button
            type="button"
            className="stardew-btn stardew-btn-secondary"
            aria-pressed={largeText}
            onClick={toggleLargeText}
          >
            A+
          </button>
          <button
            type="button"
            className="stardew-btn stardew-btn-secondary"
            aria-pressed={muted}
            onClick={toggleMuted}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className="stardew-btn stardew-btn-secondary" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </div>

      {toast && (
        <div className="stardew-panel toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <div className="stardew-panel controls-hint">
        WASD/Setas: Mover • Shift: Correr • E / Espaço: Interagir / Recolher / Salvar • N: Dia/Noite
      </div>

      <div className="touch-controls">
        <div className="dpad" aria-label="Controles direcionais">
          <div />
          <button
            type="button"
            onPointerDown={() => setVirtualInput({ up: true })}
            onPointerUp={() => setVirtualInput({ up: false })}
            onPointerLeave={() => setVirtualInput({ up: false })}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setVirtualInput({ left: true })}
            onPointerUp={() => setVirtualInput({ left: false })}
            onPointerLeave={() => setVirtualInput({ left: false })}
          >
            ◀
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setVirtualInput({ right: true })}
            onPointerUp={() => setVirtualInput({ right: false })}
            onPointerLeave={() => setVirtualInput({ right: false })}
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setVirtualInput({ down: true })}
            onPointerUp={() => setVirtualInput({ down: false })}
            onPointerLeave={() => setVirtualInput({ down: false })}
          >
            ▼
          </button>
          <div />
        </div>
        <div className="action-pad">
          <button type="button" onClick={() => setVirtualInput({ action: true })}>
            Ação
          </button>
        </div>
      </div>
    </>
  );
}
