import { useEffect, useRef } from 'react';
import { HD_ZONES, type ZoneId } from '../game/map/hdZones';
import { useGameStore } from '../store/gameStore';

const ZONE_ORDER: ZoneId[] = ['norte', 'centro', 'sul', 'barra_nova'];

export function MapDialog() {
  const mapOpen = useGameStore((s) => s.mapOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const activeZone = useGameStore((s) => s.activeZone);
  const requestTeleport = useGameStore((s) => s.requestTeleport);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (mapOpen && !dialog.open) dialog.showModal();
    else if (!mapOpen && dialog.open) dialog.close();
  }, [mapOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="map-title"
      style={{ maxWidth: 'min(94vw, 760px)' }}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        setMapOpen(false);
      }}
    >
      <div className="stardew-panel" style={{ padding: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h1 id="map-title" style={{ margin: 0, fontSize: '1.3rem' }}>
            Mapa da Ilha de Guriri
          </h1>
          <form method="dialog">
            <button type="submit" className="stardew-btn stardew-btn-secondary">
              Fechar
            </button>
          </form>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 320px) 1fr', gap: '1rem', alignItems: 'start' }}>
          <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '3px solid #734222' }}>
            <img
              src="/assets/world_map_v5.jpg"
              alt="Mapa conceitual completo da Ilha de Guriri"
              style={{ width: '100%', display: 'block' }}
            />
            {ZONE_ORDER.map((id) => {
              const z = HD_ZONES[id];
              const isHere = id === activeZone;
              return (
                <button
                  key={id}
                  type="button"
                  title={`Viajar para ${z.name}`}
                  onClick={() => requestTeleport(id)}
                  style={{
                    position: 'absolute',
                    left: `${z.mapPin.xPct}%`,
                    top: `${z.mapPin.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    width: isHere ? '24px' : '18px',
                    height: isHere ? '24px' : '18px',
                    borderRadius: '999px',
                    border: '3px solid #332014',
                    background: isHere ? '#F2B705' : '#24A19C',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
                  }}
                />
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <p style={{ margin: 0, fontSize: '0.92rem' }}>
              Clique em uma região para viajar diretamente até ela (ou caminhe pelas bordas norte/sul da avenida!):
            </p>
            {ZONE_ORDER.map((id) => {
              const z = HD_ZONES[id];
              const isHere = id === activeZone;
              return (
                <button
                  key={id}
                  type="button"
                  className={`stardew-btn ${isHere ? '' : 'stardew-btn-secondary'}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', padding: '0.6rem 0.85rem' }}
                  onClick={() => requestTeleport(id)}
                >
                  <span>
                    {isHere ? '📍 ' : '🧭 '}
                    {z.shortLabel}
                  </span>
                  <span style={{ fontSize: '0.8rem', fontWeight: 500, opacity: 0.9 }}>{z.mapPin.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </dialog>
  );
}
