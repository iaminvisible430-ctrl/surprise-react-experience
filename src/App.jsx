import React, { useEffect, useRef, useState, useCallback } from 'react';

const PALETTES = {
  solaris: {
    label: 'Solaris',
    core: '#FF9F43',
    colors: ['#FF9F43', '#EE5253', '#FECA57', '#FF6B6B', '#FFD32A'],
    glow: 'rgba(255, 159, 67, 0.35)'
  },
  nebula: {
    label: 'Nebula',
    core: '#A55EEA',
    colors: ['#A55EEA', '#45AAF2', '#FC5C65', '#D980FA', '#70A1FF'],
    glow: 'rgba(165, 94, 234, 0.35)'
  },
  aurora: {
    label: 'Aurora',
    core: '#1DD1A1',
    colors: ['#1DD1A1', '#00D2D3', '#54A0FF', '#5F27CD', '#48DBFB'],
    glow: 'rgba(29, 209, 161, 0.35)'
  }
};

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export default function App() {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const particlesRef = useRef([]);
  const ripplesRef = useRef([]);
  const modeRef = useRef('orbit');
  const paletteRef = useRef('solaris');
  const soundRef = useRef(true);

  const [mode, setMode] = useState('orbit');
  const [palette, setPalette] = useState('solaris');
  const [soundOn, setSoundOn] = useState(true);
  const [count, setCount] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const playTone = useCallback((freq, gainLevel = 0.08) => {
    if (!soundRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainLevel, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch {
      // Ignore audio restrictions
    }
  }, []);

  const spawnBurst = useCallback((x, y, amount = 12, playAudio = true) => {
    const pal = PALETTES[paletteRef.current];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    for (let i = 0; i < amount; i++) {
      const angle = (Math.PI * 2 * i) / amount + Math.random() * 0.4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const tangentX = -dy / dist;
      const tangentY = dx / dist;
      const speed = modeRef.current === 'orbit' ? 2.4 + Math.random() * 1.8 : 1.5 + Math.random() * 4.5;

      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: modeRef.current === 'orbit'
          ? tangentX * speed + (Math.random() - 0.5) * 0.8
          : Math.cos(angle) * speed,
        vy: modeRef.current === 'orbit'
          ? tangentY * speed + (Math.random() - 0.5) * 0.8
          : Math.sin(angle) * speed,
        radius: 2.2 + Math.random() * 4.2,
        color: pal.colors[Math.floor(Math.random() * pal.colors.length)],
        life: 1,
        decay: modeRef.current === 'fireworks' ? 0.012 : 0.0022
      });
    }

    if (particlesRef.current.length > 260) {
      particlesRef.current.splice(0, particlesRef.current.length - 260);
    }

    ripplesRef.current.push({
      x,
      y,
      r: 4,
      alpha: 0.7,
      color: pal.core
    });

    setCount(particlesRef.current.length);
    setHintVisible(false);

    if (playAudio) {
      const note = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      playTone(note, 0.09);
    }
  }, [playTone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 18, false);

    let animId;
    const loop = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const pal = PALETTES[paletteRef.current];

      ctx.fillStyle = 'rgba(7, 8, 13, 0.18)';
      ctx.fillRect(0, 0, w, h);

      const pulse = 18 + Math.sin(Date.now() * 0.003) * 4;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, pulse * 3.2);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.25, pal.core);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse * 3.2, 0, Math.PI * 2);
      ctx.fill();

      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        rp.r += 2.6;
        rp.alpha -= 0.02;
        if (rp.alpha <= 0) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const pts = particlesRef.current;
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        const dx = cx - p.x;
        const dy = cy - p.y;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq) || 1;

        if (modeRef.current === 'orbit') {
          const force = Math.min(0.45, 220 / (distSq + 180));
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        } else if (modeRef.current === 'vortex') {
          const pull = 0.04;
          p.vx += (dx / dist) * pull - (dy / dist) * 0.06;
          p.vy += (dy / dist) * pull + (dx / dist) * 0.06;
        } else if (modeRef.current === 'fireworks') {
          p.vy += 0.04;
        }

        p.vx *= 0.996;
        p.vy *= 0.996;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life <= 0) {
          pts.splice(i, 1);
          continue;
        }

        if (modeRef.current === 'constellation') {
          for (let j = i - 1; j >= Math.max(0, i - 16); j--) {
            const q = pts[j];
            const d = Math.hypot(p.x - q.x, p.y - q.y);
            if (d < 110) {
              ctx.strokeStyle = p.color;
              ctx.globalAlpha = (1 - d / 110) * 0.25 * p.life;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }

        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (pts.length !== count) {
        setCount(pts.length);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [spawnBurst]);

  const triggerBigBang = () => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    spawnBurst(cx, cy - 120, 28, true);
    setTimeout(() => spawnBurst(cx + 120, cy + 60, 20, true), 120);
    setTimeout(() => spawnBurst(cx - 120, cy + 60, 20, true), 240);
  };

  return (
    <div className="universe">
      <canvas
        ref={canvasRef}
        className="cosmos-canvas"
        onPointerDown={(e) => spawnBurst(e.clientX, e.clientY, 10, true)}
      />

      <header className="hud-top">
        <div className="brand">
          <span className="pulse-dot" style={{ background: PALETTES[palette].core }} />
          <h1>AETHERIUM</h1>
          <span className="pill-count">{count} stars</span>
        </div>

        <div className="hud-actions">
          <button
            className={`hud-btn ${soundOn ? 'active' : ''}`}
            onClick={() => setSoundOn((s) => !s)}
          >
            {soundOn ? 'Synth: ON' : 'Synth: OFF'}
          </button>
          <button className="hud-btn primary" onClick={triggerBigBang}>
            Big Bang ✦
          </button>
        </div>
      </header>

      {hintVisible && (
        <div className="center-hint">
          <p>Tap anywhere in the cosmos to spawn harmonic stars</p>
        </div>
      )}

      <footer className="hud-bottom">
        <div className="control-group">
          {['orbit', 'vortex', 'constellation', 'fireworks'].map((m) => (
            <button
              key={m}
              className={`chip ${mode === m ? 'is-active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="control-group">
          {Object.entries(PALETTES).map(([key, val]) => (
            <button
              key={key}
              className={`chip ${palette === key ? 'is-active' : ''}`}
              onClick={() => setPalette(key)}
            >
              <span className="swatch" style={{ background: val.core }} />
              {val.label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
