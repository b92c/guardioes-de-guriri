import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { HeroId } from '@guriri/shared';
import { api } from '../services/api';
import { useGameStore } from '../store/gameStore';

interface ZoneSlide {
  id: 'centro' | 'sul' | 'norte';
  src: string;
  label: string;
}

const ZONE_SLIDES: ZoneSlide[] = [
  { id: 'centro', src: '/assets/zones/zone_centro.jpg', label: 'Centro de Guriri' },
  { id: 'sul', src: '/assets/zones/zone_sul.jpg', label: 'Sul da Ilha' },
  { id: 'norte', src: '/assets/zones/zone_norte.jpg', label: 'Norte da Ilha' },
];

const SPLASH_DURATION_MS = 2000;
const SLIDE_INTERVAL_MS = 6000;
const MUSIC_VOLUME = 0.35;

type MusicState = 'idle' | 'playing' | 'blocked' | 'muted';

interface AuthScreenProps {
  checkingSession?: boolean;
}

export function AuthScreen({ checkingSession = false }: AuthScreenProps) {
  const setAuth = useGameStore((s) => s.setAuth);
  const [phase, setPhase] = useState<'splash' | 'login'>('splash');
  const [activeSlide, setActiveSlide] = useState(0);
  const [bgPaused, setBgPaused] = useState(false);
  const [musicState, setMusicState] = useState<MusicState>('idle');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const manuallyMutedRef = useRef(false);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [hero, setHero] = useState<HeroId>('noah');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attemptPlayMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || manuallyMutedRef.current) return;
    audio.muted = false;
    audio.volume = MUSIC_VOLUME;
    try {
      await audio.play();
      setMusicState('playing');
    } catch (err) {
      if (manuallyMutedRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setMusicState('blocked');
    }
  }, []);

  // Transition from full conceptual map splash to login/register after 2 seconds
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhase('login');
    }, SPLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Infinite slideshow loop behind login/register modal: Centro -> Sul -> Norte
  useEffect(() => {
    if (phase !== 'login' || bgPaused) return;
    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ZONE_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [phase, bgPaused]);

  // Start calm 8-bit theme music immediately on mount (welcome splash screen, t = 0)
  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = false;
    audio.volume = MUSIC_VOLUME;
    if (!manuallyMutedRef.current) {
      void audio
        .play()
        .then(() => {
          if (!cancelled) setMusicState('playing');
        })
        .catch((err) => {
          if (cancelled || manuallyMutedRef.current) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setMusicState('blocked');
        });
    }

    return () => {
      cancelled = true;
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  // If browser autoplay policy blocked playback, retry on first user interaction from t = 0
  useEffect(() => {
    if (musicState !== 'blocked' && musicState !== 'idle') return;

    const handleInteraction = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-music-toggle]')) return;
      if (!manuallyMutedRef.current && audioRef.current?.paused) {
        void attemptPlayMusic();
      }
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'click'];
    events.forEach((evt) => window.addEventListener(evt, handleInteraction, { capture: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleInteraction, { capture: true }));
    };
  }, [musicState, attemptPlayMusic]);

  function handleToggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused || musicState !== 'playing') {
      manuallyMutedRef.current = false;
      audio.muted = false;
      audio.volume = MUSIC_VOLUME;
      void audio
        .play()
        .then(() => setMusicState('playing'))
        .catch(() => setMusicState('blocked'));
    } else {
      manuallyMutedRef.current = true;
      audio.pause();
      setMusicState('muted');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ email, password, displayName, hero, guardianConsent });
      setAuth(res.user, res.save);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const currentZone = ZONE_SLIDES[activeSlide];
  const isLoginPhase = phase === 'login';
  const isPlaying = musicState === 'playing';

  return (
    <main className="welcome-stage">
      {/* Calm CC0 8-bit background music (starts immediately on welcome screen and loops until login) */}
      <audio
        ref={audioRef}
        autoPlay
        loop
        preload="auto"
        playsInline
        onPlaying={() => setMusicState('playing')}
        onPlay={() => {
          if (!audioRef.current?.paused) setMusicState('playing');
        }}
        onPause={() => {
          setMusicState(manuallyMutedRef.current ? 'muted' : 'blocked');
        }}
        onCanPlay={() => {
          if (!manuallyMutedRef.current && audioRef.current?.paused) {
            void attemptPlayMusic();
          }
        }}
      >
        <source src="/assets/audio/login_theme_8bit.ogg" type="audio/ogg" />
        <source src="/assets/audio/login_theme_8bit.m4a" type="audio/mp4" />
      </audio>

      {/* Background slideshow of island zones (Centro -> Sul -> Norte) */}
      <div className="zone-slideshow" aria-hidden="true">
        {ZONE_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.src}
            alt=""
            width={1344}
            height={756}
            fetchPriority="low"
            className={`zone-slide ${idx === activeSlide ? 'zone-slide--active' : ''} ${bgPaused ? 'zone-slide--paused' : ''}`}
          />
        ))}
        <div className="zone-scrim" />
      </div>

      {/* Initial 2-second splash screen with full conceptual map */}
      <div
        className={`welcome-splash ${isLoginPhase ? 'welcome-splash--hidden' : ''}`}
        aria-hidden={isLoginPhase}
      >
        <img
          src="/assets/world_map_v5.jpg"
          alt=""
          aria-hidden="true"
          width={832}
          height={1248}
          className="welcome-splash-backdrop"
        />
        <img
          src="/assets/world_map_v5.jpg"
          alt="Mapa conceitual completo da Ilha de Guriri"
          width={832}
          height={1248}
          fetchPriority="high"
          className="welcome-splash-map"
        />
        <div className="stardew-panel welcome-title-banner">
          <h1 className="welcome-title-heading">Guardiões de Guriri</h1>
          <p className="welcome-title-subtitle">Ilha de Guriri • São Mateus, ES</p>
          {musicState === 'blocked' && (
            <p className="welcome-audio-hint">Toque ou clique para ativar o som 8-bit</p>
          )}
        </div>
      </div>

      {/* Login / Register modal layer */}
      <div
        className={`auth-content-layer ${isLoginPhase ? 'auth-content-layer--visible' : ''}`}
        aria-hidden={!isLoginPhase}
      >
        <section className="stardew-panel auth-card" aria-labelledby="auth-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem' }}>
            <h2 id="auth-heading" style={{ margin: 0, fontSize: '1.5rem' }}>
              Guardiões de Guriri
            </h2>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#126B82', whiteSpace: 'nowrap' }}>
              São Mateus • ES
            </span>
          </div>

          <p style={{ marginTop: 0, marginBottom: '1rem' }}>
            Explore a Ilha de Guriri, proteja as tartarugas do Projeto TAMAR e mantenha nossas praias limpas!
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
            <button
              type="button"
              className={`stardew-btn ${mode === 'login' ? '' : 'stardew-btn-secondary'}`}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              Já tenho conta
            </button>
            <button
              type="button"
              className={`stardew-btn ${mode === 'register' ? '' : 'stardew-btn-secondary'}`}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
            >
              Criar conta
            </button>
          </div>

          <div aria-live="polite">
            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="auth-email">E-mail do responsável *</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Senha (mín. 6 caracteres) *</label>
              <div className="password-row">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="stardew-btn stardew-btn-secondary"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="form-field">
                  <label htmlFor="hero-name">Apelido no jogo *</label>
                  <input
                    id="hero-name"
                    name="displayName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    autoCapitalize="words"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>

                <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Escolha seu Guardião *</legend>
                  <div className="hero-picker">
                    <button
                      type="button"
                      className="hero-option"
                      aria-pressed={hero === 'noah'}
                      onClick={() => setHero('noah')}
                    >
                      <img
                        src="/assets/noah_portrait.png"
                        alt="Retrato em pixel art do Noah"
                        width={64}
                        height={64}
                        className="pixelated"
                      />
                      <span>Noah</span>
                    </button>
                    <button
                      type="button"
                      className="hero-option"
                      aria-pressed={hero === 'isis'}
                      onClick={() => setHero('isis')}
                    >
                      <img
                        src="/assets/isis_portrait.png"
                        alt="Retrato em pixel art da Isis"
                        width={64}
                        height={64}
                        className="pixelated"
                      />
                      <span>Isis</span>
                    </button>
                  </div>
                </fieldset>

                <div className="consent-row">
                  <input
                    id="guardian-consent"
                    name="guardianConsent"
                    type="checkbox"
                    required
                    checked={guardianConsent}
                    onChange={(e) => setGuardianConsent(e.target.checked)}
                  />
                  <label htmlFor="guardian-consent">
                    Sou responsável legal e autorizo o cadastro da criança para salvar o progresso do jogo (LGPD art. 14).
                  </label>
                </div>
              </>
            )}

            <button
              type="submit"
              className="stardew-btn"
              style={{ width: '100%' }}
              disabled={loading || checkingSession}
            >
              {checkingSession
                ? 'Verificando sessão...'
                : loading
                  ? 'Entrando...'
                  : mode === 'login'
                    ? 'Entrar na Ilha'
                    : 'Começar Aventura'}
            </button>
          </form>
        </section>
      </div>

      {/* Footer accessibility & audio controls (visible in login phase) */}
      {isLoginPhase && (
        <footer className="welcome-controls" aria-label="Controles de fundo e música">
          <div className="stardew-panel welcome-pill">
            <span className="welcome-zone-label">{currentZone.label}</span>
            <div className="zone-dots" role="group" aria-label="Selecionar região do mapa ao fundo">
              {ZONE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`zone-dot ${idx === activeSlide ? 'zone-dot--active' : ''}`}
                  aria-label={`Mostrar ${slide.label}`}
                  aria-current={idx === activeSlide ? 'true' : undefined}
                  onClick={() => setActiveSlide(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className="stardew-btn stardew-btn-secondary welcome-mini-btn"
              onClick={() => setBgPaused((prev) => !prev)}
            >
              {bgPaused ? 'Retomar fundo' : 'Pausar fundo'}
            </button>
          </div>

          <button
            type="button"
            data-music-toggle="true"
            className="stardew-btn welcome-music-btn"
            aria-label={isPlaying ? 'Silenciar música 8-bit' : 'Ativar música 8-bit'}
            title={isPlaying ? 'Silenciar música 8-bit' : 'Ativar música 8-bit'}
            onClick={handleToggleMusic}
          >
            {isPlaying ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            )}
          </button>
        </footer>
      )}
    </main>
  );
}
