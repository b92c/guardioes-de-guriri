import { useState, type FormEvent } from 'react';
import type { HeroId } from '@guriri/shared';
import { api } from '../services/api';
import { useGameStore } from '../store/gameStore';

export function AuthScreen() {
  const setAuth = useGameStore((s) => s.setAuth);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [hero, setHero] = useState<HeroId>('noah');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <main className="auth-wrapper">
      <section className="stardew-panel auth-card" aria-labelledby="auth-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h1 id="auth-heading" style={{ margin: 0, fontSize: '1.5rem' }}>
            Guardiões de Guriri
          </h1>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#126B82' }}>São Mateus • ES</span>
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

          <button type="submit" className="stardew-btn" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Entrando...' : mode === 'login' ? 'Entrar na Ilha' : 'Começar Aventura'}
          </button>
        </form>
      </section>
    </main>
  );
}
