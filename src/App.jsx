import React, { useState, useEffect, useRef } from 'react';

// 1. Import your local files
import introVideo from './assets/intro.mp4';
import bgMusic from './assets/flute-music.mp3';
import backgroundVideo from './assets/Background.mp4'; 

export default function App() {
  // --- STATE ---
  const [mainRevealed, setMainRevealed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalState, setModalState] = useState({ isOpen: false, type: 'success' });
  const [timeLeft, setTimeLeft] = useState({ d: '00', h: '00', m: '00', s: '00', expired: false });

  // --- REFS ---
  const entryVideoRef = useRef(null);
  const bgAudioRef = useRef(null);
  const canvasRef = useRef(null);

  // --- ENTRY GATE & AUDIO LOGIC ---
  const handleEntryClick = async () => {
    if (mainRevealed || isFadingOut) return;
    
    if (entryVideoRef.current && entryVideoRef.current.paused) {
      try {
        entryVideoRef.current.muted = false; 
        await entryVideoRef.current.play();
        
        if (bgAudioRef.current) {
          try {
            await bgAudioRef.current.play();
            setAudioPlaying(true);
          } catch(e) { console.log('Audio blocked', e) }
        }
      } catch(e) {
        console.warn('Video play blocked:', e);
      }
    }
  };

  const handleEntryVideoEnd = () => {
    if (mainRevealed) return;
    setIsFadingOut(true);
    setTimeout(() => {
      setMainRevealed(true);
      document.body.style.overflow = 'auto';
    }, 800);
  };

  const toggleAudio = async (e) => {
    e.stopPropagation();
    if (!bgAudioRef.current) return;

    if (audioPlaying) {
      bgAudioRef.current.pause();
      setAudioPlaying(false);
    } else {
      try {
        await bgAudioRef.current.play();
        setAudioPlaying(true);
      } catch(err) { console.warn(err); }
    }
  };

  // --- CANVAS PETALS EFFECT ---
  useEffect(() => {
    if (!mainRevealed || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const COLORS = ['#D4806A','#E8C07A','#C9963E','#B85940','#EEDDD3','#F5E4C0'];
    const COUNT = window.innerWidth < 600 ? 28 : 52;
    const petals = [];

    class Petal {
      constructor() { this.reset(true); }
      reset(initial) {
        this.x = Math.random() * canvas.width;
        this.y = initial ? Math.random() * canvas.height * 2 - canvas.height : -20;
        this.r = 4 + Math.random() * 5;
        this.vx = (Math.random() - 0.5) * 0.8;
        this.vy = 0.6 + Math.random() * 1.2;
        this.rot = Math.random() * Math.PI * 2;
        this.drot = (Math.random() - 0.5) * 0.04;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.alpha = 0.5 + Math.random() * 0.4;
      }
      update() {
        this.x += this.vx + Math.sin(this.y * 0.01) * 0.4;
        this.y += this.vy;
        this.rot += this.drot;
        if (this.y > canvas.height + 20) this.reset(false);
      }
      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.r * 0.55, this.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (let i = 0; i < COUNT; i++) petals.push(new Petal());

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      petals.forEach(p => { p.update(); p.draw(); });
      animationFrameId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [mainRevealed]);

  // --- COUNTDOWN EFFECT (Targeted to May 30, 2026) ---
  useEffect(() => {
    if (!mainRevealed) return;
    const target = new Date('May 30, 2026 11:00:00 GMT+0530').getTime();

    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft({ expired: true });
        return;
      }
      const fmt = n => String(n).padStart(2, '0');
      setTimeLeft({
        d: fmt(Math.floor(diff / 86400000)),
        h: fmt(Math.floor((diff % 86400000) / 3600000)),
        m: fmt(Math.floor((diff % 3600000) / 60000)),
        s: fmt(Math.floor((diff % 60000) / 1000)),
        expired: false
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [mainRevealed]);

  // --- SCROLL REVEAL OBSERVERS ---
  useEffect(() => {
    if (!mainRevealed) return;

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('revealed');
          revealObserver.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('unlocked');
          videoObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    document.querySelectorAll('.event-video-wrap').forEach(w => videoObserver.observe(w));

    return () => {
      revealObserver.disconnect();
      videoObserver.disconnect();
    };
  }, [mainRevealed]);

  // --- FORM SUBMISSION ---
  const handleRSVPSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    data.clientId = 'tanmay-tanya-wedding-2026';
    data.attending_events = formData.getAll('attending_events');

    try {
      const res = await fetch('https://wedding-backend-k67l.onrender.com/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      setModalState({ isOpen: true, type: result.success ? 'success' : 'error' });
      if (result.success) e.target.reset();
    } catch(err) {
      console.error(err);
      setModalState({ isOpen: true, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttendingChange = (e) => {
    const isDeclining = e.target.value === 'no';
    document.querySelectorAll('.optional-card').forEach(el => {
      el.style.opacity = isDeclining ? '0.4' : '1';
      el.style.pointerEvents = isDeclining ? 'none' : 'auto';
    });
  };

  return (
    <>
      <style>{`
        /* --- DESIGN SYSTEM --- */
        :root {
            --cream:        #FFF8F3;
            --cream-2:      #FDF0E8;
            --terracotta:   #B85940;
            --terra-dark:   #8B3E28;
            --terra-light:  #D4806A;
            --gold:         #C9963E;
            --gold-light:   #E8C07A;
            --gold-pale:    #F5E4C0;
            --burgundy:     #5C2233;
            --text-dark:    #2E1810;
            --text-mid:     #6B4535;
            --text-light:   #9E7060;
            --border:       #EEDDD3;
            --white:        #FFFFFF;
            --shadow-warm:  0 20px 60px -10px rgba(92,34,51,0.12);
            --shadow-gold:  0 4px 24px rgba(201,150,62,0.18);
        }

        *, *::before, *::after { 
            box-sizing: border-box; 
            margin: 0; 
            padding: 0; 
            -webkit-tap-highlight-color: transparent;
        }

        html { scroll-behavior: smooth; }

        body {
            background-color: var(--cream);
            color: var(--text-dark);
            font-family: 'Cormorant Garamond', Georgia, serif;
            overflow-x: hidden;
            overflow: ${mainRevealed ? 'auto' : 'hidden'};
        }

        /* --- TYPOGRAPHY --- */
        @import url('https://fonts.googleapis.com/css2?family=Great+Vibes&family=Pinyon+Script&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&family=Tenor+Sans&display=swap');
        
        .script    { font-family: 'Great Vibes', cursive; }
        .serif     { font-family: 'Cormorant Garamond', serif; }
        .sans      { font-family: 'Tenor Sans', sans-serif; }

        .shimmer-gold {
            background: linear-gradient(105deg, var(--terra-dark) 20%, var(--gold) 40%, var(--gold-light) 50%, var(--gold) 60%, var(--terra-dark) 80%);
            background-size: 200% auto;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            animation: shimmer 4s linear infinite;
        }
        @keyframes shimmer { to { background-position: 200% center; } }

        /* --- CANVAS --- */
        #petals-canvas {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            pointer-events: none; z-index: 1; opacity: 0; transition: opacity 1.5s ease;
        }
        #petals-canvas.active { opacity: 1; }
        
        /* --- SCROLL REVEAL --- */
        .reveal {
            opacity: 0; transform: translateY(25px);
            transition: opacity 1.2s ease-out, transform 1.2s ease-out;
        }
        .reveal.revealed { opacity: 1; transform: translateY(0); }
        .reveal-delay-1 { transition-delay: 0.1s; }
        .reveal-delay-2 { transition-delay: 0.2s; }
        .reveal-delay-3 { transition-delay: 0.35s; }

        /* --- ENTRY GATE --- */
        #entry-gate {
            position: fixed; inset: 0; background: #0a0505; z-index: 9999;
            display: flex; align-items: center; justify-content: center;
            cursor: pointer; transition: opacity 0.8s ease;
            user-select: none; -webkit-user-select: none;
        }
        #entry-gate video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        #entry-gate.fade-out { opacity: 0; pointer-events: none; }

        /* --- AUDIO BTN --- */
        #audio-btn {
            position: fixed; bottom: 1.5rem; right: 1.5rem; width: 52px; height: 52px;
            border-radius: 50%; background: var(--terracotta); border: 2px solid rgba(255,255,255,0.25);
            color: white; display: flex; align-items: center; justify-content: center;
            cursor: pointer; z-index: 900; box-shadow: 0 4px 20px rgba(184,89,64,0.4);
            transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        #audio-btn:hover { transform: scale(1.1); box-shadow: 0 6px 28px rgba(184,89,64,0.5); }

        /* --- ORNAMENTS --- */
        .ornament { display: flex; align-items: center; justify-content: center; gap: 1rem; margin: 0 auto; }
        .ornament-line { height: 1px; width: 80px; background: linear-gradient(to right, transparent, var(--gold)); }
        .ornament-line.rev { background: linear-gradient(to left, transparent, var(--gold)); }
        .section-label { font-family: 'Tenor Sans', sans-serif; font-size: 0.65rem; letter-spacing: 0.35em; text-transform: uppercase; color: var(--gold); display: block; margin-bottom: 0.75rem; }

        /* --- HERO --- */
        #hero { position: relative; min-height: 100dvh; display: flex; align-items: center; justify-content: center; overflow: hidden; background: var(--cream-2); padding: 3rem 1rem; }
        #hero-bg-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; opacity: 0.22; z-index: 0; }
        .hero-frame { position: absolute; inset: 1.25rem; pointer-events: none; z-index: 2; }
        .hero-frame::before, .hero-frame::after, .hero-frame span::before, .hero-frame span::after { content: ''; position: absolute; width: 60px; height: 60px; border-color: var(--gold); border-style: solid; opacity: 0.5; }
        .hero-frame::before { top:0; left:0; border-width: 1px 0 0 1px; }
        .hero-frame::after  { top:0; right:0; border-width: 1px 1px 0 0; }
        .hero-frame span::before { bottom:0; left:0; border-width: 0 0 1px 1px; }
        .hero-frame span::after  { bottom:0; right:0; border-width: 0 1px 1px 0; }

        .hero-card {
            position: relative; z-index: 3; max-width: 540px; width: 100%;
            background: rgba(255,255,255,0.85); backdrop-filter: blur(20px);
            border: 1px solid rgba(201,150,62,0.2); border-radius: 2rem;
            padding: clamp(2.5rem, 6vw, 3.5rem) clamp(1.5rem, 5vw, 3rem);
            box-shadow: var(--shadow-warm), 0 0 0 1px rgba(255,255,255,0.6) inset;
            text-align: center; animation: heroCardIn 1.6s ease-out both; animation-delay: 0.2s;
            display: flex; flex-direction: column; align-items: center;
        }
        @keyframes heroCardIn { from { opacity:0; transform: scale(0.96) translateY(20px); } to { opacity:1; transform: scale(1) translateY(0); } }

        .ganesh-icon { height: 60px; width: auto; object-fit: contain; margin: 0 auto 0.75rem; animation: floatIcon 4s ease-in-out infinite; }
        @keyframes floatIcon { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

        .blessings-text { font-style: italic; font-size: 1.05rem; color: var(--text-mid); line-height: 1.5; margin-bottom: 1.75rem; padding: 0 1rem; }
        .couple-name { font-family: 'Pinyon Script', cursive; font-size: clamp(3rem, 11vw, 4.8rem); line-height: 1.1; display: block; letter-spacing: 0.02em; padding: 0.2rem 0; }
        .family-line { font-size: 0.9rem; font-weight: 500; color: var(--text-dark); line-height: 1.4; margin-top: 0.5rem; }
        .family-subline { font-size: 0.78rem; font-style: italic; color: var(--text-light); line-height: 1.3; margin-top: 0.2rem; }

        .ampersand-wrap { display: flex; align-items: center; justify-content: center; gap: 1rem; margin: 1.5rem 0; width: 100%; }
        .ampersand-line { height: 1px; width: 40px; background: var(--border); }
        .ampersand { font-family: 'Great Vibes', cursive; font-size: 2.2rem; color: var(--gold); line-height: 1; }

        .card-corner { position: absolute; width: 32px; height: 32px; border-color: rgba(201,150,62,0.35); border-style: solid; }
        .card-corner.tl { top:16px; left:16px; border-width: 1px 0 0 1px; border-radius: 4px 0 0 0; }
        .card-corner.tr { top:16px; right:16px; border-width: 1px 1px 0 0; border-radius: 0 4px 0 0; }
        .card-corner.bl { bottom:16px; left:16px; border-width: 0 0 1px 1px; border-radius: 0 0 0 4px; }
        .card-corner.br { bottom:16px; right:16px; border-width: 0 1px 1px 0; border-radius: 0 0 4px 0; }

        .scroll-cue { position: absolute; bottom: 2rem; left: 50%; transform: translateX(-50%); z-index: 5; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; opacity: 0.7; animation: scrollBounce 2s ease infinite; }
        .scroll-cue p { font-family: 'Tenor Sans', sans-serif; font-size: 0.6rem; letter-spacing: 0.3em; text-transform: uppercase; color: var(--text-mid); }
        .scroll-cue svg { color: var(--text-mid); width: 18px; }
        @keyframes scrollBounce { 0%,100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(8px); } }

        /* --- SECTIONS --- */
        #countdown-section, #venue-section, #rsvp-section { padding: 5rem 1.5rem; background: var(--cream); }
        #memories-section, #events-section { padding: 5rem 1.5rem; background: var(--cream-2); }
        
        .section-heading { font-family: 'Great Vibes', cursive; font-size: clamp(3rem, 10vw, 5rem); line-height: 1.1; color: var(--terracotta); }
        
        .countdown-card, .form-card { background: var(--white); border-radius: 2rem; border: 1px solid var(--border); box-shadow: var(--shadow-warm); text-align: center; }
        .countdown-card { max-width: 440px; margin: 0 auto; padding: 3rem 2rem; }
        .countdown-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
        .countdown-unit { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
        .countdown-number { font-size: clamp(2.8rem, 10vw, 3.5rem); font-weight: 300; color: var(--text-dark); line-height: 1; position: relative; }
        .countdown-number::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 1px; background: linear-gradient(to right, transparent, var(--gold), transparent); }
        .countdown-label { font-family: 'Tenor Sans', sans-serif; font-size: 0.55rem; letter-spacing: 0.25em; text-transform: uppercase; color: var(--terracotta); }

        .memories-frame { max-width: 420px; margin: 3rem auto 0; position: relative; }
        .memories-frame::before { content: ''; position: absolute; inset: -12px; border: 1px solid rgba(201,150,62,0.35); border-radius: 2rem; transform: rotate(2deg); }
        .memories-frame::after { content: ''; position: absolute; inset: -6px; border: 1px solid rgba(201,150,62,0.2); border-radius: 1.8rem; transform: rotate(-1deg); }
        .memories-inner { position: relative; z-index: 1; border-radius: 1.5rem; overflow: hidden; border: 1px solid var(--border); box-shadow: var(--shadow-warm); }
        .memories-inner video { width: 100%; display: block; aspect-ratio: 1080/1600; object-fit: cover; }

        .venue-card { max-width: 560px; margin: 0 auto; background: var(--white); border-radius: 2rem; overflow: hidden; box-shadow: var(--shadow-warm); border: 1px solid var(--border); }
        .venue-img { width: 100%; height: 220px; object-fit: cover; display: block; }
        .venue-info { padding: 2rem; }
        .venue-name { font-family: 'Great Vibes', cursive; font-size: 2.6rem; color: var(--terracotta); margin-bottom: 0.25rem; }
        .venue-address { font-style: italic; font-size: 0.95rem; color: var(--text-mid); line-height: 1.6; margin-bottom: 1.5rem; }
        .venue-map { width: 100%; height: 220px; border: 0; display: block; }
        .directions-btn { display: inline-block; margin: 1.5rem auto 0; background: var(--terracotta); color: white; font-family: 'Tenor Sans', sans-serif; font-size: 0.7rem; letter-spacing: 0.25em; text-transform: uppercase; text-decoration: none; padding: 0.9rem 2.5rem; border-radius: 9999px; transition: all 0.25s ease; box-shadow: 0 4px 16px rgba(184,89,64,0.35); }

        .event-block { max-width: 420px; margin: 0 auto 4rem; }
        .event-title { font-family: 'Great Vibes', cursive; font-size: 2.8rem; color: var(--terracotta); margin-bottom: 0.15rem; }
        .event-subtitle { font-family: 'Tenor Sans', sans-serif; font-size: 0.62rem; letter-spacing: 0.3em; text-transform: uppercase; color: var(--text-light); margin-bottom: 1.25rem; }
        .event-video-wrap { border-radius: 1.5rem; overflow: hidden; border: 1px solid var(--border); box-shadow: var(--shadow-warm); position: relative; background: #1a0d08; max-height: 250px; transition: max-height 1.4s cubic-bezier(0.25, 1, 0.5, 1); }
        .event-video-wrap.unlocked { max-height: 1000px; }
        .event-video-wrap video { width: 100%; height: auto; display: block; }
        .event-video-wrap::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 120px; background: linear-gradient(to top, rgba(26,13,8,0.7), transparent); pointer-events: none; transition: opacity 1.4s ease; }
        .event-video-wrap.unlocked::after { opacity: 0; }
        .event-sep { display: flex; align-items: center; justify-content: center; gap: 1rem; margin: 2rem auto; max-width: 200px; opacity: 0.5; }
        .event-sep-line { height: 1px; flex: 1; background: var(--gold); }
        .event-sep-dot  { width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }

        /* --- RSVP --- */
        .rsvp-form { max-width: 520px; margin: 0 auto; }
        .form-card { padding: 2rem; margin-bottom: 1.25rem; }
        .form-card-title { font-style: italic; font-size: 1.3rem; font-weight: 600; color: var(--terracotta); margin-bottom: 0.35rem; }
        .form-card-subtitle { font-size: 0.9rem; color: var(--text-light); margin-bottom: 1.25rem; }
        .field-label { font-family: 'Tenor Sans', sans-serif; font-size: 0.6rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--text-light); display: block; margin-bottom: 0.4rem; }
        .field-input { width: 100%; background: var(--cream); border: 0; border-bottom: 1.5px solid var(--border); padding: 0.6rem 0.25rem; font-family: 'Cormorant Garamond', serif; font-size: 1.05rem; color: var(--text-dark); outline: none; transition: border-color 0.2s ease; }
        .field-input:focus { border-color: var(--terracotta); }
        select.field-input { appearance: none; -webkit-appearance: none; background-image: url("data:image/svg+xml;charset=US-ASCII,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%23B85940' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.5rem center; background-size: 12px; cursor: pointer; }
        
        .radio-pill { display: inline-flex; flex: 1; align-items: center; justify-content: center; padding: 0.75rem 1.25rem; border: 1.5px solid var(--border); border-radius: 9999px; cursor: pointer; font-family: 'Tenor Sans', sans-serif; font-size: 0.65rem; letter-spacing: 0.15em; text-transform: uppercase; color: var(--text-mid); transition: all 0.25s ease; text-align: center; }
        .radio-pill input[type="radio"] { display: none; }
        .radio-pill:has(input:checked) { background: var(--terracotta); border-color: var(--terracotta); color: white; }
        .radio-pill-row { display: flex; gap: 0.75rem; flex-wrap: wrap; }

        .checkbox-pill { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1.25rem; border: 1.5px solid var(--border); border-radius: 0.75rem; cursor: pointer; transition: all 0.25s ease; font-size: 1.1rem; color: var(--text-mid); text-align: left; }
        .checkbox-pill input[type="checkbox"] { display: none; }
        .checkbox-pill:has(input:checked) { background: var(--terracotta); border-color: var(--terracotta); color: white; }
        .checkbox-pill:has(input:checked) small { color: rgba(255, 255, 255, 0.85); }
        .checkbox-row { display: flex; flex-direction: column; gap: 0.6rem; }
        .checkbox-date { font-family: 'Tenor Sans', sans-serif; font-size: 0.65rem; letter-spacing: 0.1em; opacity: 0.7; display: block; margin-top: 0.2rem; }

        .circle-select { display: flex; gap: 1.5rem; justify-content: center; }
        .circle-opt { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; cursor: pointer; }
        .circle-opt input { display: none; }
        .circle-face { width: 60px; height: 60px; border-radius: 50%; border: 1.5px solid var(--border); background: var(--cream); display: flex; align-items: center; justify-content: center; font-family: 'Great Vibes', cursive; font-size: 1.5rem; color: var(--terracotta); transition: all 0.25s ease; }
        .circle-opt:has(input:checked) .circle-face { background: var(--terracotta); border-color: var(--terracotta); color: white; box-shadow: 0 4px 16px rgba(184,89,64,0.35); }
        .circle-opt-label { font-family: 'Tenor Sans', sans-serif; font-size: 0.58rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--text-light); }

        .mood-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
        .mood-opt { cursor: pointer; border: 1.5px solid var(--border); border-radius: 0.75rem; padding: 1rem 0.75rem; text-align: center; font-size: 0.95rem; color: var(--text-mid); transition: all 0.25s ease; }
        .mood-opt input { display: none; }
        .mood-opt:has(input:checked) { background: var(--terracotta); border-color: var(--terracotta); color: white; }

        .text-area { width: 100%; background: var(--cream); border: 1px solid var(--border); border-radius: 0.75rem; padding: 0.85rem 1rem; font-size: 1rem; color: var(--text-dark); outline: none; resize: none; transition: border-color 0.2s ease; line-height: 1.5; }
        .text-area:focus { border-color: var(--terracotta); }

        .submit-btn { width: 100%; background: var(--terracotta); color: white; border: none; border-radius: 9999px; padding: 1.1rem; font-family: 'Tenor Sans', sans-serif; font-size: 0.72rem; letter-spacing: 0.25em; text-transform: uppercase; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 6px 24px rgba(184,89,64,0.35); position: relative; overflow: hidden; }
        .submit-btn::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to right, transparent, rgba(255,255,255,0.15), transparent); transform: translateX(-100%); transition: transform 0.5s ease; }
        .submit-btn:hover::after { transform: translateX(100%); }
        .submit-btn:hover { background: var(--terra-dark); transform: translateY(-2px); box-shadow: 0 10px 32px rgba(184,89,64,0.45); }
        .submit-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

        /* --- FOOTER --- */
        #footer-section { background: var(--burgundy); padding: 5rem 1.5rem; color: white; }
        .footer-grid { max-width: 680px; margin: 0 auto; display: grid; grid-template-columns: 1fr; gap: 3.5rem; text-align: center; }
        @media (min-width: 640px) { .footer-grid { grid-template-columns: 1fr 1fr; } }
        .footer-heading { font-family: 'Great Vibes', cursive; font-size: 2.6rem; color: var(--gold-light); margin-bottom: 1.25rem; display: block; }
        .footer-list { list-style: none; font-style: italic; font-size: 1rem; line-height: 2; color: rgba(255,255,255,0.8); }
        .footer-endnote { grid-column: 1 / -1; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 2.5rem; text-align: center; }
        
        .insta-handle { position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); text-decoration: none; color: #fff; font-family: 'Tenor Sans', sans-serif; font-size: 12px; letter-spacing: 0.5px; opacity: 0.6; }

        /* --- MODAL --- */
        #rsvp-modal { position: fixed; inset: 0; background: rgba(30,10,5,0.65); backdrop-filter: blur(10px); z-index: 9000; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
        .modal-card { background: var(--white); border-radius: 1.5rem; max-width: 360px; width: 100%; padding: 2.5rem 2rem 2rem; text-align: center; box-shadow: 0 30px 80px rgba(0,0,0,0.25); animation: modalIn 0.4s cubic-bezier(0.16,1,0.3,1) both; }
        @keyframes modalIn { from { opacity:0; transform: scale(0.9) translateY(20px); } to { opacity:1; transform: scale(1) translateY(0); } }
        .modal-icon-ring { width: 72px; height: 72px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; }
        .modal-title { font-family: 'Great Vibes', cursive; font-size: 3rem; margin-bottom: 0.5rem; }
        .modal-msg { font-style: italic; color: var(--text-light); font-size: 1rem; line-height: 1.6; margin-bottom: 1.75rem; }
        .modal-close-btn { background: var(--terracotta); color: white; border: none; border-radius: 9999px; padding: 0.85rem 2.5rem; font-family: 'Tenor Sans', sans-serif; font-size: 0.65rem; letter-spacing: 0.2em; text-transform: uppercase; cursor: pointer; transition: all 0.2s ease; width: 100%; }
        .modal-close-btn:hover { background: var(--terra-dark); }
        
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* --- ENTRY VIDEO GATE --- */}
      {!mainRevealed && (
        <div id="entry-gate" className={isFadingOut ? 'fade-out' : ''} onClick={handleEntryClick}>
          {/* Overlay Text you requested */}
          <div className="absolute top-1/3 left-0 w-full text-center z-10 font-serif text-[#fdfbf7] drop-shadow-lg pointer-events-none px-4">
          </div>

          <video ref={entryVideoRef} playsInline preload="auto" muted onEnded={handleEntryVideoEnd}>
            <source src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Ashish%20%26%20Ayushi/Entry%20Video%20Best%20Wedding%20Invite%20(22).mp4#t=0.001" type="video/mp4" />
          </video>
        </div>
      )}

      {/* --- BACKGROUND AUDIO --- */}
      <audio ref={bgAudioRef} loop preload="metadata">
        <source src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Ashish%20%26%20Ayushi/Jashn-E-Bahaaraa%20(Instrumental%20-%20Flute)%20%5B-2w18bd-ZQ4%5D.mp3" type="audio/mpeg" />
      </audio>

      {/* --- AUDIO TOGGLE BUTTON --- */}
      <button id="audio-btn" onClick={toggleAudio}>
        {audioPlaying ? (
          <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{ width: '22px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/>
          </svg>
        ) : (
          <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{ width: '22px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"/>
          </svg>
        )}
      </button>

      {/* --- MAIN CONTENT --- */}
      <canvas id="petals-canvas" ref={canvasRef} className={mainRevealed ? 'active' : ''}></canvas>

      {mainRevealed && (
        <div id="main-content" style={{ display: 'block' }}>
          
          {/* HERO SECTION */}
          <section id="hero">
            <video id="hero-bg-video" autoPlay loop muted playsInline>
              <source src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/common-assets/Background.mp4" type="video/mp4" />
            </video>

            <div className="hero-frame"><span></span></div>

            <div className="hero-card">
              <div className="card-corner tl"></div>
              <div className="card-corner tr"></div>
              <div className="card-corner bl"></div>
              <div className="card-corner br"></div>

              <img className="ganesh-icon" src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Shriya%20%26%20Ashutosh/Vianyak%20png.png" alt="Shri Ganesh" />
              <p style={{fontFamily:"'Tenor Sans',sans-serif", fontSize:"0.62rem", letterSpacing:"0.3em", color:"var(--terracotta)", textTransform:"uppercase", marginBottom:"1.25rem"}}>
                ॥ श्री गणेशाय नमः ॥<br/>
                वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ<br/>निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा
              </p>

              <p className="blessings-text">
                Our families request the honor of your presence at the wedding ceremony of
              </p>
              
              <div className="couple-block">
                <span className="couple-name shimmer-gold">Tanmay</span>
                <p className="family-line">Son of Mr & Mrs Sharma</p>
              </div>

              <div className="ampersand-wrap">
                <div className="ampersand-line"></div>
                <span className="ampersand">&</span>
                <div className="ampersand-line"></div>
              </div>

              <div className="couple-block">
                <span className="couple-name shimmer-gold">Tanya</span>
                <p className="family-line">Daughter of Mr & Mrs Singh</p>
              </div>
            </div>

            <div className="scroll-cue">
              <p>Scroll</p>
              <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3"/>
              </svg>
            </div>
          </section>

          {/* COUNTDOWN SECTION */}
          <section id="countdown-section">
            <div className="countdown-card reveal">
              <span className="section-label">SAVE THE DATE</span>
              <p className="countdown-quote">A lifetime of togetherness begins with one sacred step</p>
              <p className="countdown-date">May 30 2026</p>

              {timeLeft.expired ? (
                <p style={{ gridColumn: '1/-1', fontFamily: "'Great Vibes', cursive", fontSize: '3rem', color: 'var(--terracotta)' }}>We're Married!</p>
              ) : (
                <div className="countdown-grid">
                  <div className="countdown-unit">
                    <span className="countdown-number">{timeLeft.d}</span>
                    <span className="countdown-label">Days</span>
                  </div>
                  <div className="countdown-unit">
                    <span className="countdown-number">{timeLeft.h}</span>
                    <span className="countdown-label">Hours</span>
                  </div>
                  <div className="countdown-unit">
                    <span className="countdown-number">{timeLeft.m}</span>
                    <span className="countdown-label">Mins</span>
                  </div>
                  <div className="countdown-unit">
                    <span className="countdown-number">{timeLeft.s}</span>
                    <span className="countdown-label">Secs</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* OUR STORY SECTION */}
          <section id="memories-section">
            <div className="text-center reveal">
              <span className="section-label">Our Story</span>
              <h2 className="section-heading" style={{color:"var(--terracotta)"}}>A Journey of Love</h2>
              <div className="ornament mt-4">
                <div className="ornament-line rev"></div>
                <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24" style={{color:"var(--gold)"}}>
                  <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
                </svg>
                <div className="ornament-line"></div>
              </div>
            </div>

            <div className="memories-frame reveal reveal-delay-2">
              <div className="memories-inner">
                <video autoPlay loop muted playsInline>
                  <source src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Ashish%20%26%20Ayushi/Ashish%20%26%20Ayushi%20swiper%20%20(2).mp4" type="video/mp4" />
                </video>
              </div>
            </div>

            <div className="reveal reveal-delay-3" style={{marginTop:"3rem", maxWidth: "480px", margin: "3rem auto 0", padding: "0 1.5rem"}}>
              <p style={{color:"var(--text-mid)", fontStyle:"italic", fontSize:"1.05rem", lineHeight: "1.7", textAlign: "center"}}>
                <strong>How It Started:</strong><br/>Two strangers, one unexpected spark - and suddenly the world felt a little different.<br/><br/>
                <strong>First Real Date:</strong><br/>Coffee turned into dinner, dinner turned into hours - we didn't want the night to end.<br/><br/>
                <strong>Making It Official:</strong><br/>Somewhere between the inside jokes and late night calls, we realised this was it.<br/><br/>
                <strong>The Proposal:</strong><br/>One question, one yes - and everything we'd imagined finally had a date on the calendar.
              </p>
            </div>
          </section>

          {/* VENUE SECTION */}
          <section id="venue-section">
            <div className="text-center reveal">
              <span className="section-label">Where Love Awaits</span>
              <h2 className="section-heading" style={{color:"var(--terracotta)"}}>Our Cherished<br/>Venue</h2>
              <div className="ornament" style={{marginTop:"1rem", marginBottom:"2rem"}}>
                <div className="ornament-line rev"></div>
                <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24" style={{color:"var(--gold)"}}>
                  <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
                </svg>
                <div className="ornament-line"></div>
              </div>
            </div>

            <div className="venue-card reveal reveal-delay-2">
              <img className="venue-img" src="https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Ashish%20%26%20Ayushi/Venue.webp" alt="Tivoli Lotus Court" />
              <div className="venue-info text-center">
                <h3 className="venue-name">Tivoli Lotus Court</h3>
                <p className="venue-address">
                  Sector 117 Main Rd, near Capetown Society Road,<br/>
                  Sector 74, Noida, Uttar Pradesh
                </p>
                <iframe className="venue-map" 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3503.7441589333527!2d77.3879482150813!3d28.57744398243953!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390cef9bb1731671%3A0x6b1cc41dbf0891d4!2sTivoli%20Lotus%20Court!5e0!3m2!1sen!2sin!4v1680000000000!5m2!1sen!2sin"
                  allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Map">
                </iframe>
                <br/>
                <a className="directions-btn" href="https://www.google.com/maps/search/?api=1&query=Tivoli+Lotus+Court+Noida" target="_blank" rel="noreferrer">Get Directions</a>
              </div>
            </div>
          </section>

          {/* EVENTS SECTION */}
          <section id="events-section">
            <div className="text-center reveal" style={{marginBottom:"3rem"}}>
              <span className="section-label">The Celebration Unfolds</span>
              <h2 className="section-heading" style={{color:"var(--terracotta)"}}>Wedding<br/>Events</h2>
              <div className="ornament mt-4">
                <div className="ornament-line rev"></div>
                <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24" style={{color:"var(--gold)"}}>
                  <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
                </svg>
                <div className="ornament-line"></div>
              </div>
            </div>

            {[
              { id: 'I', title: 'Mehendi', vid: '136.mp4' },
              { id: 'II', title: 'Sangeet', vid: '138.mp4' },
              { id: 'III', title: 'Wedding', vid: '140.mp4' },
            ].map((event, index) => (
              <React.Fragment key={event.id}>
                <div className="event-block reveal">
                  <div className="text-center mb-4">
                    <p className="event-subtitle">Wedding Events</p>
                    <h3 className="event-title">{event.title}</h3>
                  </div>
                  <div className="event-video-wrap">
                    <video autoPlay muted loop playsInline>
                      <source src={`https://pub-1953a6673e864f3488c645252f75de98.r2.dev/Ashish%20%26%20Ayushi/${event.vid}`} type="video/mp4" />
                    </video>
                  </div>
                </div>
                {index < 2 && (
                  <div className="event-sep reveal">
                    <div className="event-sep-line"></div>
                    <div className="event-sep-dot"></div>
                    <div className="event-sep-line"></div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </section>

          {/* RSVP SECTION */}
          <section id="rsvp-section">
            <div className="text-center reveal">
              <span className="section-label">Join the Celebration</span>
              <h2 className="section-heading" style={{color:"var(--terracotta)"}}>Celebrate<br/>With Us</h2>
              <p className="reveal reveal-delay-2 mt-4" style={{fontStyle:"italic", color:"var(--text-light)", fontSize:"1.1rem", marginBottom:"2.5rem"}}>
                A few fun questions before the big day!
              </p>
            </div>

            <form id="rsvp-form" className="rsvp-form" onSubmit={handleRSVPSubmit}>
              <div className="form-card reveal">
                <p className="form-card-title">Guest Details</p>
                <div className="field-group">
                  <label className="field-label" htmlFor="f-name">Your Name</label>
                  <input className="field-input" type="text" id="f-name" name="name" required placeholder="Full name" />
                </div>
                <div className="field-group" style={{marginBottom: 0}}>
                  <label className="field-label" htmlFor="f-phone">Phone Number</label>
                  <input className="field-input" type="tel" id="f-phone" name="phone" required placeholder="+91 00000 00000" />
                </div>
              </div>

              <div className="form-card reveal reveal-delay-1">
                <p className="form-card-title">Will you join us?</p>
                <div className="radio-pill-row">
                  <label className="radio-pill">
                    <input type="radio" name="attending" value="yes" defaultChecked onChange={handleAttendingChange} />
                    Joyfully Accept 🎉
                  </label>
                  <label className="radio-pill">
                    <input type="radio" name="attending" value="no" onChange={handleAttendingChange} />
                    Regrettably Decline
                  </label>
                </div>
              </div>

              <div className="optional-card form-card reveal reveal-delay-1" id="guests-card">
                <p className="form-card-title">Party Size</p>
                <p className="form-card-subtitle">Including yourself, how many guests?</p>
                <div className="field-group" style={{marginBottom: 0}}>
                  <select className="field-input" name="guest_count" required>
                    <option value="1">1 (Just me)</option>
                    <option value="2">2 Guests</option>
                    <option value="3">3 Guests</option>
                    <option value="4">4 Guests</option>
                    <option value="5">5 Guests</option>
                    <option value="6+">6+ Guests</option>
                  </select>
                </div>
              </div>

              <div className="optional-card form-card reveal reveal-delay-1" id="events-card">
                <p className="form-card-title">Events You'll Attend</p>
                <p className="form-card-subtitle">Select the events you will be joining us for</p>
                <div className="checkbox-row">
                  <label className="checkbox-pill">
                    <div>
                      <span>Mehendi</span>
                    </div>
                    <input type="checkbox" name="attending_events" value="Mehendi" defaultChecked />
                  </label>
                  <label className="checkbox-pill">
                    <div>
                      <span>Sangeet</span>
                    </div>
                    <input type="checkbox" name="attending_events" value="Sangeet" defaultChecked />
                  </label>
                  <label className="checkbox-pill">
                    <div>
                      <span>Wedding</span>
                    </div>
                    <input type="checkbox" name="attending_events" value="Wedding" defaultChecked />
                  </label>
                </div>
              </div>

              <div className="optional-card form-card reveal reveal-delay-1" id="extra-cards">
                <p className="form-card-title">Make a Guess</p>
                <p className="form-card-subtitle">Who will get emotional first?</p>
                <div className="circle-select">
                  <label className="circle-opt">
                    <input type="radio" name="guess_emotional_first" value="Tanmay" />
                    <div className="circle-face">T</div>
                    <span className="circle-opt-label">Tanmay</span>
                  </label>
                  <label className="circle-opt">
                    <input type="radio" name="guess_emotional_first" value="Tanya" />
                    <div className="circle-face">T</div>
                    <span className="circle-opt-label">Tanya</span>
                  </label>
                  <label className="circle-opt">
                    <input type="radio" name="guess_emotional_first" value="Both" />
                    <div className="circle-face">B</div>
                    <span className="circle-opt-label">Both</span>
                  </label>
                </div>
                <p style={{textAlign:"center", fontSize:"0.85rem", color:"var(--text-light)", fontStyle:"italic", marginTop:"1rem"}}>
                  Reveal after the wedding 😉
                </p>
              </div>

              <div className="optional-card form-card reveal reveal-delay-2" id="mood-card">
                <p className="form-card-title">Your Wedding Mood</p>
                <p className="form-card-subtitle">I'm coming for...</p>
                <div className="mood-grid">
                  <label className="mood-opt"><input type="radio" name="wedding_mood" value="The Food" /> The Food 🍛</label>
                  <label className="mood-opt"><input type="radio" name="wedding_mood" value="The Dance Floor" /> Dance Floor 💃</label>
                  <label className="mood-opt"><input type="radio" name="wedding_mood" value="The Love" /> The Love ❤️</label>
                  <label className="mood-opt"><input type="radio" name="wedding_mood" value="All of It" /> All of It ✨</label>
                </div>
              </div>

              <div className="form-card reveal reveal-delay-2">
                <p className="form-card-title">Leave Us a Note</p>
                <p className="form-card-subtitle">Share a wish or memory.</p>
                <textarea className="text-area" name="message" rows="3" placeholder="Write something from the heart..."></textarea>
                <p style={{fontSize:"0.8rem", color:"var(--text-light)", fontStyle:"italic", marginTop:"0.6rem"}}>🔥 This becomes a digital memory book.</p>
              </div>

              <div className="form-card reveal reveal-delay-3">
                <p className="form-card-title">Words for Forever</p>
                <p className="form-card-subtitle">Advice for married life.</p>
                <textarea className="text-area" name="advice_for_forever" rows="3" placeholder="One piece of advice..."></textarea>
              </div>

              <div className="reveal reveal-delay-3" style={{marginTop:"2rem"}}>
                <button type="submit" className="submit-btn" disabled={isSubmitting}>
                  <span>{isSubmitting ? 'Sending...' : 'Send Love'}</span>
                  {isSubmitting && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{verticalAlign:"middle", marginLeft:"8px"}} className="spin">
                      <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
                      <path d="M12 2a10 10 0 0110 10" strokeOpacity="0.75"/>
                    </svg>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* FOOTER SECTION */}
          <section id="footer-section" style={{ position: 'relative' }}>
            <div style={{textAlign:"center", marginBottom:"3rem"}} className="reveal">
              <span style={{fontFamily:"'Great Vibes',cursive", fontSize:"4rem", color:"var(--gold-light)", display:"block", lineHeight:"1.1"}}>
                Tanmay & Tanya
              </span>
              <div style={{display:"flex", alignItems:"center", justifyContent:"center", gap:"1rem", marginTop:"1rem", opacity:"0.4"}}>
                <div style={{height:"1px", width:"60px", background:"var(--gold-light)"}}></div>
                <span style={{color:"var(--gold-light)", fontSize:"1.1rem"}}>♥</span>
                <div style={{height:"1px", width:"60px", background:"var(--gold-light)"}}></div>
              </div>
            </div>

            <div className="footer-grid">
              <div className="reveal">
                <span className="footer-heading">With Compliments From</span>
                <ul className="footer-list">
                  <li>Mr & Mrs Sharma</li>
                  <li>Mr & Mrs Singh</li>
                </ul>
              </div>

              <div className="footer-endnote reveal">
                <div style={{opacity:"0.4", height:"1px", width:"120px", background:"var(--gold-light)", margin:"0 auto 2rem"}}></div>
                <p style={{fontFamily:"'Cormorant Garamond',serif", fontStyle:"italic", fontSize:"0.95rem", color:"rgba(255,255,255,0.5)"}}>
                  30th May 2026 · Tivoli Lotus Court, Noida
                </p>
              </div>
            </div>
            <br/><br/>
            <a href="https://www.instagram.com/invitevibes_/" target="_blank" rel="noreferrer" className="insta-handle">
               @invitevibes_
            </a>
          </section>
        </div>
      )}

      {/* --- SUCCESS/ERROR MODAL --- */}
      {modalState.isOpen && (
        <div id="rsvp-modal" className="open" onClick={() => setModalState({ ...modalState, isOpen: false })}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-icon-ring" style={{ background: modalState.type === 'success' ? 'rgba(184,89,64,0.1)' : 'rgba(220,38,38,0.08)' }}>
              {modalState.type === 'success' ? (
                <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
              ) : (
                <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{color:"#dc2626"}}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              )}
            </div>
            <h3 className="modal-title" style={{ color: modalState.type === 'error' ? '#dc2626' : 'var(--terracotta)' }}>
              {modalState.type === 'success' ? 'Thank You!' : 'Oops!'}
            </h3>
            <p className="modal-msg">
              {modalState.type === 'success' ? "We can't wait to celebrate with you on our special day!" : "There was an error submitting your RSVP. Please try again."}
            </p>
            <button className="modal-close-btn" onClick={() => setModalState({ ...modalState, isOpen: false })}>Close</button>
          </div>
        </div>
      )}

    </>
  );
}