document.addEventListener('DOMContentLoaded', () => {
  const MAP_URL = 'https://maps.app.goo.gl/tVXsxTWFu6kFn22N6?g_st=ic';
  const EVENT_TARGET_ISO = '2026-12-21T20:00:00+05:00';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ------------------------------------------------------------------------
  // 1. Accessible Toast Helper (Single Centralized Live Region)
  // ------------------------------------------------------------------------
  const toastEl = document.getElementById('toast');
  const toastMsgEl = document.getElementById('toast-message');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3200);
  }

  // ------------------------------------------------------------------------
  // 2. Mobile Navigation Drawer
  // ------------------------------------------------------------------------
  const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  function setDrawerOpen(isOpen) {
    if (!mobileMenuBtn || !mobileDrawer) return;
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.hidden = !isOpen;
    const icon = mobileMenuBtn.querySelector('i');
    if (icon) {
      icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    }
  }

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const currentlyOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!currentlyOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenuBtn.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        mobileMenuBtn.focus();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 3. Sound Toggle & Celebratory Chimes (Tone.js with Web Audio fallback)
  // ------------------------------------------------------------------------
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  let isSoundMuted = false;

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      isSoundMuted = !isSoundMuted;
      soundToggleBtn.setAttribute('aria-pressed', String(!isSoundMuted));
      soundToggleBtn.setAttribute(
        'aria-label',
        isSoundMuted ? 'Unmute celebration sound' : 'Mute celebration sound'
      );
      const icon = soundToggleBtn.querySelector('i');
      if (icon) {
        icon.className = isSoundMuted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
      }
      showToast(isSoundMuted ? 'Celebration sound muted' : 'Celebration sound enabled');
    });
  }

  let fwBurstSynth = null;
  let fwCrackleNoise = null;
  let fwWhooshSynth = null;
  let fwSoundCooldown = 0;

  async function initFireworkAudio() {
    if (isSoundMuted) return;
    try {
      if (typeof Tone === 'undefined') return;
      await Tone.start();

      if (!fwBurstSynth) {
        fwBurstSynth = new Tone.MembraneSynth({
          pitchDecay: 0.08,
          octaves: 4,
          oscillator: { type: 'sine' },
          envelope: { attack: 0.005, decay: 0.45, sustain: 0, release: 0.3 },
          volume: -6,
        }).toDestination();
      }

      if (!fwCrackleNoise) {
        const filter = new Tone.Filter(2400, 'bandpass').toDestination();
        fwCrackleNoise = new Tone.NoiseSynth({
          noise: { type: 'white' },
          envelope: { attack: 0.005, decay: 0.35, sustain: 0, release: 0.2 },
          volume: -12,
        }).connect(filter);
      }

      if (!fwWhooshSynth) {
        const hpFilter = new Tone.Filter(800, 'highpass').toDestination();
        fwWhooshSynth = new Tone.NoiseSynth({
          noise: { type: 'pink' },
          envelope: { attack: 0.05, decay: 0.3, sustain: 0, release: 0.1 },
          volume: -18,
        }).connect(hpFilter);
      }
    } catch {
      // Audio blocked or unavailable; continue silently.
    }
  }

  function playFireworkExplosionSound() {
    if (isSoundMuted) return;
    try {
      if (typeof Tone === 'undefined' || !fwBurstSynth || !fwCrackleNoise) return;
      const now = Tone.now();
      if (now - fwSoundCooldown < 0.16) return;
      fwSoundCooldown = now;
      fwBurstSynth.triggerAttackRelease('C1', '8n', now);
      fwCrackleNoise.triggerAttackRelease('8n', now + 0.03);
    } catch {
      // Ignore audio errors
    }
  }

  function playFireworkLaunchSound() {
    if (isSoundMuted) return;
    try {
      if (typeof Tone === 'undefined' || !fwWhooshSynth) return;
      fwWhooshSynth.triggerAttackRelease('8n', Tone.now());
    } catch {
      // Ignore audio errors
    }
  }

  function playGentleChimeFallback() {
    if (isSoundMuted) return;
    try {
      if (typeof Tone !== 'undefined') {
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.02, decay: 0.4, sustain: 0.1, release: 0.9 },
          volume: -14,
        }).toDestination();
        const now = Tone.now();
        synth.triggerAttackRelease(['D5', 'F#5', 'A5'], '4n', now);
        synth.triggerAttackRelease(['E5', 'G#5', 'B5'], '4n', now + 0.18);
      }
    } catch {
      // Ignore audio errors
    }
  }

  // ------------------------------------------------------------------------
  // 4. Fireworks & Marigold Sparkle Celebration Canvas
  // ------------------------------------------------------------------------
  const fwCanvas = document.getElementById('fireworks-canvas');
  const fwCtx = fwCanvas ? fwCanvas.getContext('2d') : null;
  let fwParticles = [];
  let fwRockets = [];
  let fwAnimating = false;

  const fwColors = [
    '#E8A324', // Marigold
    '#EB6B1D', // Tangerine
    '#B51958', // Rich Magenta
    '#C92A67', // Berry Rose
    '#F3A6B6', // Coral Pink
    '#F6EFE2', // Warm Ivory
    '#145E44', // Forest Green
  ];

  function resizeFireworksCanvas() {
    if (!fwCanvas) return;
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
  }

  resizeFireworksCanvas();
  window.addEventListener('resize', resizeFireworksCanvas);

  function createFireworkBurst(x, y) {
    playFireworkExplosionSound();
    const particleCount = 60;
    const baseColor = fwColors[Math.floor(Math.random() * fwColors.length)];

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.2;
      const speed = 1.8 + Math.random() * 5.0;
      fwParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.013 + Math.random() * 0.013,
        color: Math.random() > 0.35 ? baseColor : fwColors[Math.floor(Math.random() * fwColors.length)],
        size: 1.6 + Math.random() * 2.3,
        trail: [],
      });
    }
  }

  function launchRocket(targetX, targetY) {
    if (!fwCanvas) return;
    playFireworkLaunchSound();
    const startX = targetX + (Math.random() - 0.5) * 120;
    const startY = fwCanvas.height;
    const frames = 26 + Math.floor(Math.random() * 10);
    fwRockets.push({
      x: startX,
      y: startY,
      vx: (targetX - startX) / frames,
      vy: (targetY - startY) / frames,
      framesLeft: frames,
      color: '#E8A324',
    });
  }

  function animateFireworks() {
    if (!fwAnimating || !fwCtx || !fwCanvas) return;
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);

    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const r = fwRockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.framesLeft--;

      fwCtx.save();
      fwCtx.beginPath();
      fwCtx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      fwCtx.fillStyle = r.color;
      fwCtx.shadowBlur = 10;
      fwCtx.shadowColor = '#E8A324';
      fwCtx.fill();
      fwCtx.restore();

      if (r.framesLeft <= 0) {
        createFireworkBurst(r.x, r.y);
        fwRockets.splice(i, 1);
      }
    }

    for (let i = fwParticles.length - 1; i >= 0; i--) {
      const p = fwParticles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 5) p.trail.shift();

      p.vx *= 0.97;
      p.vy *= 0.97;
      p.vy += 0.065;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        fwParticles.splice(i, 1);
        continue;
      }

      fwCtx.save();
      fwCtx.globalAlpha = Math.max(0, p.alpha);
      if (p.trail.length > 1) {
        fwCtx.beginPath();
        fwCtx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let t = 1; t < p.trail.length; t++) {
          fwCtx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        fwCtx.strokeStyle = p.color;
        fwCtx.lineWidth = p.size * 0.85;
        fwCtx.stroke();
      }

      fwCtx.beginPath();
      fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fwCtx.fillStyle = p.color;
      fwCtx.shadowBlur = 8;
      fwCtx.shadowColor = p.color;
      fwCtx.fill();
      fwCtx.restore();
    }

    if (fwRockets.length > 0 || fwParticles.length > 0) {
      requestAnimationFrame(animateFireworks);
    } else {
      fwAnimating = false;
      fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    }
  }

  async function triggerFireworksShow() {
    await initFireworkAudio();
    if (prefersReducedMotion.matches || !fwCanvas || !fwCtx) {
      playGentleChimeFallback();
      return;
    }

    resizeFireworksCanvas();
    if (!fwAnimating) {
      fwAnimating = true;
      requestAnimationFrame(animateFireworks);
    }

    const w = fwCanvas.width;
    const h = fwCanvas.height;
    const bursts = [
      { delay: 0, x: w * 0.5, y: h * 0.28 },
      { delay: 280, x: w * 0.25, y: h * 0.34 },
      { delay: 520, x: w * 0.75, y: h * 0.32 },
      { delay: 840, x: w * 0.38, y: h * 0.22 },
      { delay: 1120, x: w * 0.62, y: h * 0.24 },
      { delay: 1460, x: w * 0.5, y: h * 0.2 },
    ];

    bursts.forEach((b) => {
      setTimeout(() => {
        if (!fwAnimating) {
          fwAnimating = true;
          requestAnimationFrame(animateFireworks);
        }
        launchRocket(b.x, b.y);
      }, b.delay);
    });
  }

  // ------------------------------------------------------------------------
  // 5. Welcome Curtain Open Handler (with inert management)
  // ------------------------------------------------------------------------
  const welcomeCurtain = document.getElementById('welcome-curtain');
  const openInvitationBtn = document.getElementById('open-invitation-btn');
  const pageHeaderNav = document.querySelector('.site-nav');
  const pageMain = document.getElementById('main-content');
  const pageFooter = document.querySelector('.site-footer');

  function setPageInert(isInert) {
    [pageHeaderNav, pageMain, pageFooter].forEach((el) => {
      if (!el) return;
      el.inert = isInert;
    });
  }

  if (welcomeCurtain && openInvitationBtn) {
    setPageInert(true);

    openInvitationBtn.addEventListener('click', () => {
      setPageInert(false);
      welcomeCurtain.classList.add('is-closing');

      const finishClose = () => {
        welcomeCurtain.classList.add('is-hidden');
        initScratchCard(true);
        const mainHeading = document.getElementById('main-heading');
        if (mainHeading) {
          mainHeading.focus({ preventScroll: true });
        }
      };

      const runningAnims = welcomeCurtain.getAnimations ? welcomeCurtain.getAnimations() : [];
      if (prefersReducedMotion.matches || runningAnims.length === 0) {
        finishClose();
      } else {
        setTimeout(finishClose, 850);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 6. High-DPI Rectangular Marigold & Brass Scratch-to-Reveal Date Card
  // ------------------------------------------------------------------------
  const scratchCanvas = document.getElementById('scratch-canvas');
  const sCtx = scratchCanvas ? scratchCanvas.getContext('2d', { willReadFrequently: true }) : null;
  const scratchInstruction = document.getElementById('scratch-instruction');
  const instantRevealBtn = document.getElementById('instant-reveal-btn');
  const celebrateAgainBtn = document.getElementById('celebrate-again-btn');
  const countdownStatus = document.getElementById('countdown-status');

  let isDrawing = false;
  let isDateRevealed = false;
  let lastScratchWidth = 0;

  function drawRoundedRectPath(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function initScratchCard(force = false) {
    if (!scratchCanvas || !sCtx || isDateRevealed) return;
    const rect = scratchCanvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Avoid wiping user's partial scratch when mobile browser address bar changes height only
    if (!force && Math.abs(rect.width - lastScratchWidth) < 2) return;
    lastScratchWidth = rect.width;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scratchCanvas.width = Math.round(rect.width * dpr);
    scratchCanvas.height = Math.round(rect.height * dpr);

    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const cx = w / 2;
    const cy = h / 2;

    sCtx.save();
    drawRoundedRectPath(sCtx, 0, 0, w, h, 14);
    sCtx.clip();

    // Rich Marigold & Antique Brass Foil Gradient
    const grad = sCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#D68A18');
    grad.addColorStop(0.28, '#E8A324');
    grad.addColorStop(0.52, '#FCEBB6');
    grad.addColorStop(0.78, '#C69B3D');
    grad.addColorStop(1, '#A87B26');

    sCtx.globalCompositeOperation = 'source-over';
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, w, h);

    // Subtle Inner Ornamental Border in Deep Pine
    sCtx.strokeStyle = 'rgba(9, 46, 33, 0.55)';
    sCtx.lineWidth = 1.25;
    drawRoundedRectPath(sCtx, 7, 7, w - 14, h - 14, 10);
    sCtx.stroke();

    // Foil Label Text
    sCtx.fillStyle = '#092E21';
    sCtx.font = '600 12px "Cinzel", Georgia, serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('SCRATCH TO REVEAL', cx, cy - 9);
    sCtx.font = '600 11px "Cinzel", Georgia, serif';
    sCtx.fillText('THE MEHNDI DATE', cx, cy + 10);
    sCtx.restore();

    const dateInner = scratchCanvas.parentElement.querySelector('.scratch-date-inner');
    if (dateInner) {
      dateInner.classList.add('is-ready');
    }
  }

  function getPointerPos(e) {
    const rect = scratchCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function scratchAt(x, y) {
    if (!sCtx || isDateRevealed) return;
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.beginPath();
    sCtx.arc(x, y, 24, 0, Math.PI * 2);
    sCtx.fill();
    checkScratchProgress();
  }

  let checkThrottle = 0;
  function checkScratchProgress() {
    if (!sCtx || !scratchCanvas) return;
    checkThrottle++;
    if (checkThrottle % 5 !== 0) return;

    const imageData = sCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height);
    const pixels = imageData.data;
    let transparentPixels = 0;
    const totalSampled = pixels.length / 16;

    for (let i = 3; i < pixels.length; i += 16) {
      if (pixels[i] === 0) transparentPixels++;
    }

    const percent = Math.round((transparentPixels / totalSampled) * 100);
    if (percent > 5 && percent < 38 && scratchInstruction) {
      scratchInstruction.textContent = `Revealed ${percent}% — keep scratching`;
    }
    if (percent >= 38) {
      completeReveal();
    }
  }

  function completeReveal() {
    if (isDateRevealed) return;
    isDateRevealed = true;
    if (scratchCanvas) {
      const dateInner = scratchCanvas.parentElement.querySelector('.scratch-date-inner');
      if (dateInner) {
        dateInner.classList.add('is-ready');
      }
      scratchCanvas.style.opacity = '0';
      scratchCanvas.style.pointerEvents = 'none';
    }
    if (scratchInstruction) {
      scratchInstruction.textContent = 'Monday • Mehndi 8:00 PM – 11:00 PM';
    }
    if (instantRevealBtn) {
      instantRevealBtn.hidden = true;
    }
    if (celebrateAgainBtn) {
      celebrateAgainBtn.hidden = false;
    }
    if (countdownStatus) {
      countdownStatus.textContent = 'Monday, 21st December 2026 • 8:00 PM – 11:00 PM';
    }
    triggerFireworksShow();
    showToast('Date Revealed: 21st December 2026');
  }

  if (celebrateAgainBtn) {
    celebrateAgainBtn.addEventListener('click', () => {
      triggerFireworksShow();
      showToast('Celebrating Zainab Javed — 21st December 2026');
    });
  }

  if (scratchCanvas) {
    scratchCanvas.addEventListener('pointerdown', (e) => {
      isDrawing = true;
      scratchCanvas.setPointerCapture(e.pointerId);
      const p = getPointerPos(e);
      scratchAt(p.x, p.y);
    });
    scratchCanvas.addEventListener('pointermove', (e) => {
      if (!isDrawing) return;
      const p = getPointerPos(e);
      scratchAt(p.x, p.y);
    });
    const stopDrawing = () => {
      isDrawing = false;
    };
    scratchCanvas.addEventListener('pointerup', stopDrawing);
    scratchCanvas.addEventListener('pointercancel', stopDrawing);
  }

  if (instantRevealBtn) {
    instantRevealBtn.addEventListener('click', completeReveal);
  }

  initScratchCard(true);
  window.addEventListener('resize', () => {
    if (!isDateRevealed) initScratchCard(false);
  });

  // ------------------------------------------------------------------------
  // 7. Live Countdown to Monday, 21st December 2026 (8:00 PM PKT)
  // ------------------------------------------------------------------------
  const targetDateMs = new Date(EVENT_TARGET_ISO).getTime();
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');

  function updateCountdown() {
    if (!cdDays || !cdHours || !cdMinutes || !cdSeconds) return;
    const distance = targetDateMs - Date.now();
    if (distance <= 0) {
      cdDays.textContent = '00';
      cdHours.textContent = '00';
      cdMinutes.textContent = '00';
      cdSeconds.textContent = '00';
      if (countdownStatus) {
        countdownStatus.textContent = "Celebrating Zainab's Mehndi Tonight • 8:00 PM – 11:00 PM";
      }
      return;
    }

    cdDays.textContent = String(Math.floor(distance / (1000 * 60 * 60 * 24))).padStart(2, '0');
    cdHours.textContent = String(Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0');
    cdMinutes.textContent = String(Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
    cdSeconds.textContent = String(Math.floor((distance % (1000 * 60)) / 1000)).padStart(2, '0');
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ------------------------------------------------------------------------
  // 8. Copy Venue Link (Clipboard API with Fallback)
  // ------------------------------------------------------------------------
  const copyLocationBtn = document.getElementById('copy-location-btn');
  if (copyLocationBtn) {
    copyLocationBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(MAP_URL);
          showToast('Google Maps link copied');
          return;
        }
      } catch {
        // Fall back to temporary textarea below
      }

      const tempInput = document.createElement('textarea');
      tempInput.value = MAP_URL;
      tempInput.setAttribute('readonly', '');
      tempInput.style.position = 'fixed';
      tempInput.style.opacity = '0';
      document.body.appendChild(tempInput);
      tempInput.select();
      try {
        document.execCommand('copy');
        showToast('Google Maps link copied');
      } catch {
        showToast(MAP_URL);
      } finally {
        document.body.removeChild(tempInput);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 9. Download .ics Calendar Event (21 Dec 2026, 8:00 PM - 11:00 PM PKT)
  // ------------------------------------------------------------------------
  const downloadIcsBtn = document.getElementById('download-ics-btn');
  if (downloadIcsBtn) {
    downloadIcsBtn.addEventListener('click', () => {
      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Zainab Javed Mehndi//EN',
        'BEGIN:VEVENT',
        'DTSTART:20261221T150000Z',
        'DTEND:20261221T180000Z',
        'SUMMARY:Mehndi Celebrations - Zainab Javed',
        `DESCRIPTION:With joyful hearts and prayers, Mr. Javed Iqbal Awan requests the pleasure of your company at the colorful Mehndi Celebrations of his dearest daughter Zainab Javed at Ibrahim Farmhouse, Green Acres, Lahore (8:00 PM - 11:00 PM). Venue Pin: ${MAP_URL}`,
        `LOCATION:Ibrahim Farmhouse, 786-II Main Blvd, Green Acres, Lahore (${MAP_URL})`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Zainab_Javed_Mehndi_21Dec2026.ics');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Calendar invite downloaded');
    });
  }

  // ------------------------------------------------------------------------
  // 10. Scroll Reveal Fallback (Only when CSS View Timelines unsupported)
  // ------------------------------------------------------------------------
  const supportsViewTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

  if (!supportsViewTimeline && prefersReducedMotion.matches === false) {
    const revealEls = document.querySelectorAll('.reveal');
    revealEls.forEach((el) => el.classList.add('reveal-io-pending'));

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-active');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  // ------------------------------------------------------------------------
  // 11. Still Floating 3D Corner Floral Frames (Content & Card Boxes Only)
  // ------------------------------------------------------------------------
  function attachFloralCorner(container, position) {
    const corner = document.createElement('div');
    corner.className = `floral-corner floral-corner--${position}`;
    corner.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = 'assets/corner-floral.png';
    img.alt = '';
    img.width = 1024;
    img.height = 1024;
    img.loading = container.closest('.welcome-curtain') ? 'eager' : 'lazy';
    img.decoding = 'async';

    corner.appendChild(img);
    container.appendChild(corner);
  }

  document.querySelectorAll('.hairline-card, .venue-card, .curtain-card').forEach((box) => {
    box.classList.add('floral-box');
    box.querySelectorAll('.floral-corner').forEach((el) => el.remove());
    ['tl', 'tr', 'bl', 'br'].forEach((pos) => attachFloralCorner(box, pos));
  });
});
