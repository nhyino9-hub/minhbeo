/* APP.JS - INTERACTIVE LOGIC, ANIMATIONS & SYNTHESIZED SOUNDS */

// --- GLOBAL GAME & APP STATE ---
const state = {
  isSoundMuted: false,
  game1HeartsCaught: 0,
  game1Completed: false,
  wheelSpun: false,
  game2ActiveStep: 1,
  game2Completed: false,
  openedTimelineItems: new Set(),
  galleryReactions: { 1: 0, 2: 0, 3: 0 },
  loveMeterActivated: false
};

// --- YOUTUBE PLAYER INTEGRATION ---
// Load YouTube IFrame API dynamically
let ytPlayer = null;
let isYtReady = false;

const ytTag = document.createElement('script');
ytTag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(ytTag, firstScriptTag);

window.onYouTubeIframeAPIReady = function() {
  ytPlayer = new YT.Player('ytPlayer', {
    height: '1',
    width: '1',
    videoId: 'KmOVNVZEP9o',
    playerVars: {
      'autoplay': 0,
      'controls': 0,
      'disablekb': 1,
      'fs': 0,
      'loop': 1,
      'playlist': 'KmOVNVZEP9o',
      'modestbranding': 1,
      'rel': 0,
      'showinfo': 0
    },
    events: {
      'onReady': onPlayerReady,
      'onError': onPlayerError
    }
  });
};

function onPlayerReady(event) {
  isYtReady = true;
  console.log("YouTube Player is ready and loaded.");
}

function onPlayerError(event) {
  console.warn("YouTube Player encountered an error. Falling back to Synthesizer.", event);
  isYtReady = false;
}

// --- WEB AUDIO API: SYNTHESIZED SOUNDS ---
// Avoids loading external files, works offline, lightweight, responsive.
let audioCtx = null;
let bgMusicInterval = null;
let bgMusicTimeouts = [];

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

// Synthesize a brief tone
function playSynthSound(freq, type, duration, vol = 0.1) {
  if (state.isSoundMuted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type; // 'sine', 'square', 'sawtooth', 'triangle'
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Sound effects presets
const sounds = {
  openEnvelope: () => {
    playSynthSound(300, 'sine', 0.2, 0.15);
    setTimeout(() => playSynthSound(450, 'sine', 0.2, 0.15), 100);
    setTimeout(() => playSynthSound(600, 'sine', 0.3, 0.2), 200);
  },
  catchHeart: () => {
    playSynthSound(523.25, 'triangle', 0.15, 0.15); // C5
    setTimeout(() => playSynthSound(659.25, 'triangle', 0.2, 0.15), 80); // E5
  },
  cardFlip: () => {
    playSynthSound(220, 'sine', 0.1, 0.1);
    setTimeout(() => playSynthSound(330, 'sine', 0.15, 0.1), 50);
  },
  spinWheel: () => {
    let tickCount = 0;
    const interval = setInterval(() => {
      playSynthSound(400 - (tickCount * 10), 'triangle', 0.05, 0.05);
      tickCount++;
      if (tickCount > 15) clearInterval(interval);
    }, 150);
  },
  spinComplete: () => {
    playSynthSound(392.00, 'sine', 0.1, 0.15); // G4
    setTimeout(() => playSynthSound(523.25, 'sine', 0.1, 0.15), 100); // C5
    setTimeout(() => playSynthSound(659.25, 'sine', 0.1, 0.15), 200); // E5
    setTimeout(() => playSynthSound(783.99, 'sine', 0.3, 0.2), 300); // G5
  },
  dragSuccess: () => {
    playSynthSound(440, 'triangle', 0.15, 0.1); // A4
    setTimeout(() => playSynthSound(554.37, 'triangle', 0.15, 0.1), 100); // C#5
    setTimeout(() => playSynthSound(659.25, 'triangle', 0.3, 0.15), 200); // E5
  },
  dragFail: () => {
    playSynthSound(220, 'sawtooth', 0.3, 0.1);
  },
  chestOpen: () => {
    playSynthSound(349.23, 'sine', 0.15, 0.15); // F4
    setTimeout(() => playSynthSound(440.00, 'sine', 0.15, 0.15), 100); // A4
    setTimeout(() => playSynthSound(523.25, 'sine', 0.15, 0.15), 200); // C5
    setTimeout(() => playSynthSound(698.46, 'sine', 0.4, 0.25), 300); // F5
  },
  reaction: () => {
    playSynthSound(659.25, 'sine', 0.15, 0.12);
    setTimeout(() => playSynthSound(880.00, 'sine', 0.25, 0.15), 80);
  },
  loveExplode: () => {
    let now = audioCtx ? audioCtx.currentTime : 0;
    // Play ascending arpeggios + white noise-like synth sweep
    for(let i = 0; i < 8; i++) {
      setTimeout(() => {
        playSynthSound(400 + (i * 80), 'triangle', 0.3, 0.08);
      }, i * 60);
    }
  },
  kissReveal: () => {
    // Joyful, lush synthesized burst
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
    notes.forEach((freq, index) => {
      setTimeout(() => {
        playSynthSound(freq, 'sine', 0.3, 0.1);
        playSynthSound(freq / 2, 'triangle', 0.3, 0.1);
      }, index * 80);
    });
  }
};

// Continuous romantic chords for Lee Hi - ONLY (Fmaj7 - G7 - Em7 - Am7)
// mapped by sequencer steps
const chordProgression = {
  0: [174.61, 220.00, 261.63, 329.63], // Fmaj7 (F3, A3, C4, E4) at step 0
  4: [196.00, 246.94, 293.66, 349.23], // G7 at step 4
  8: [164.81, 196.00, 246.94, 293.66], // Em7 at step 8
  12: [220.00, 261.63, 329.63, 392.00], // Am7 at step 12
  16: [174.61, 220.00, 261.63, 329.63], // Fmaj7 at step 16
  20: [196.00, 246.94, 293.66, 349.23], // G7 at step 20
  24: [164.81, 196.00, 246.94, 293.66], // Em7 at step 24
  28: [220.00, 261.63, 329.63, 392.00]  // Am7 at step 28
};

// Chorus melody notes of "ONLY - Lee Hi": "Be my only one..."
// 32 steps, 400ms per step
const melodyProgression = [
  392.00, 659.25, 587.33, 523.25, // 0-3: "Be my on-ly"
  440.00, 523.25, 587.33, 0,      // 4-7: "one (rest) (rest) (rest)"
  523.25, 587.33, 659.25, 587.33, // 8-11: "eo-seo nae pu-me"
  523.25, 440.00, 392.00, 0,      // 12-15: "an-gyeob-wa"
  392.00, 659.25, 587.33, 523.25, // 16-19: "du-go sip-ji"
  440.00, 523.25, 587.33, 0,      // 20-23: "an-ha"
  659.25, 587.33, 523.25, 587.33, // 24-27: "nae gyeo-te"
  523.25, 0,      0,      0       // 28-31: "it-seo-jwo"
];

let currentStep = 0;

function playSequencerStep() {
  if (state.isSoundMuted || !audioCtx) return;

  // Play chord if defined for this step
  if (chordProgression[currentStep]) {
    const chordNotes = chordProgression[currentStep];
    chordNotes.forEach(freq => {
      playSynthSound(freq, 'sine', 1.5, 0.025); // Soft sine chord pad
    });
  }

  // Play melody note
  const melFreq = melodyProgression[currentStep];
  if (melFreq > 0) {
    playSynthSound(melFreq, 'triangle', 0.45, 0.05); // Triangle wave piano
    
    // Echo
    setTimeout(() => {
      if (!state.isSoundMuted) {
        playSynthSound(melFreq, 'sine', 0.25, 0.015);
      }
    }, 150);
  }

  currentStep = (currentStep + 1) % 32;
}

let externalAudio = null;

function startBgMusic() {
  initAudio();
  if (bgMusicInterval || externalAudio) return;

  const soundToggle = document.getElementById('soundToggle');
  if (soundToggle) {
    const icon = soundToggle.querySelector('.icon');
    const text = soundToggle.querySelector('.text');
    if (icon) icon.textContent = '🔊';
    if (text) text.textContent = 'Tắt Nhạc';
  }

  // 1. Try to play the official YouTube video audio
  if (isYtReady && ytPlayer) {
    try {
      ytPlayer.setVolume(50);
      ytPlayer.playVideo();
      console.log("Playing official YouTube audio for Lee Hi - ONLY.");
      return;
    } catch (e) {
      console.warn("Failed to play YouTube video, trying local file fallback.", e);
    }
  }

  // 2. Try to load local assets/only.mp3 file
  externalAudio = new Audio('assets/only.mp3');
  externalAudio.loop = true;
  externalAudio.volume = 0.4;
  
  let playPromise = externalAudio.play();
  
  if (playPromise !== undefined) {
    playPromise.then(_ => {
      console.log("Playing assets/only.mp3 successfully.");
    }).catch(error => {
      console.log("Assets/only.mp3 not found/blocked. Falling back to Synthesized 'ONLY - Lee Hi' theme.");
      externalAudio = null;
      
      // 3. Fallback to chiptune piano synthesis
      currentStep = 0;
      playSequencerStep();
      bgMusicInterval = setInterval(playSequencerStep, 400);
    });
  }
}

function stopBgMusic() {
  const soundToggle = document.getElementById('soundToggle');
  if (soundToggle) {
    const icon = soundToggle.querySelector('.icon');
    const text = soundToggle.querySelector('.text');
    if (icon) icon.textContent = '🎵';
    if (text) text.textContent = 'Bật Nhạc';
  }

  if (isYtReady && ytPlayer) {
    try {
      ytPlayer.pauseVideo();
    } catch (e) {
      console.warn("Failed to pause YouTube video:", e);
    }
  }
  if (externalAudio) {
    externalAudio.pause();
    externalAudio = null;
  }
  if (bgMusicInterval) {
    clearInterval(bgMusicInterval);
    bgMusicInterval = null;
  }
}

// --- CANVAS PARTICLE SYSTEM ---
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let particles = [];
let floatingHearts = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Particle Class
class Particle {
  constructor(x, y, color, type = 'heart') {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 12 + 6;
    this.speedX = Math.random() * 6 - 3;
    this.speedY = Math.random() * -6 - 2; // Upwards burst
    this.gravity = 0.15;
    this.color = color;
    this.type = type; // 'heart', 'sparkle', 'firework'
    this.alpha = 1;
    this.decay = Math.random() * 0.015 + 0.01;
    this.rotation = Math.random() * 360;
    this.rotSpeed = Math.random() * 4 - 2;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.speedY += this.gravity; // Apply gravity
    this.rotation += this.rotSpeed;
    this.alpha -= this.decay;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;

    if (this.type === 'heart') {
      // Draw Heart shape
      ctx.beginPath();
      ctx.moveTo(0, 0);
      // Left curve
      ctx.bezierCurveTo(-this.size/2, -this.size/2, -this.size, -this.size/3, -this.size, 0);
      ctx.bezierCurveTo(-this.size, this.size/2, -this.size/3, this.size*0.8, 0, this.size);
      // Right curve
      ctx.bezierCurveTo(this.size/3, this.size*0.8, this.size, this.size/2, this.size, 0);
      ctx.bezierCurveTo(this.size, -this.size/3, this.size/2, -this.size/2, 0, 0);
      ctx.fill();
    } else if (this.type === 'sparkle') {
      // Draw 4-point star/sparkle
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(0, -this.size);
        ctx.rotate(Math.PI / 4);
        ctx.lineTo(0, -this.size / 3);
        ctx.rotate(Math.PI / 4);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Simple circle
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Background Floating Hearts Class
class FloatingHeart {
  constructor() {
    this.reset();
    this.y = Math.random() * canvas.height; // Random starting height initially
  }

  reset() {
    this.x = Math.random() * canvas.width;
    this.y = canvas.height + Math.random() * 100;
    this.size = Math.random() * 14 + 8;
    this.speedY = Math.random() * -1.5 - 0.5; // Floating upwards
    this.speedX = Math.sin(Math.random() * Math.PI) * 0.5;
    this.wiggle = Math.random() * 0.02;
    this.wiggleCount = Math.random() * 100;
    // Cute pastel pinks, roses, purples
    const colors = ['#FFC0CB', '#F8BBD0', '#F48FB1', '#FF80AB', '#E1BEE7', '#F3E5F5'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
    this.alpha = Math.random() * 0.4 + 0.2;
  }

  update() {
    this.y += this.speedY;
    this.wiggleCount += this.wiggle;
    this.x += Math.sin(this.wiggleCount) * 0.6;
    if (this.y < -50) {
      this.reset();
    }
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(-Math.PI / 4); // Standard tilt
    ctx.fillStyle = this.color;
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-this.size/2, -this.size/2, -this.size, -this.size/3, -this.size, 0);
    ctx.bezierCurveTo(-this.size, this.size/2, -this.size/3, this.size*0.8, 0, this.size);
    ctx.bezierCurveTo(this.size/3, this.size*0.8, this.size, this.size/2, this.size, 0);
    ctx.bezierCurveTo(this.size, -this.size/3, this.size/2, -this.size/2, 0, 0);
    ctx.fill();
    
    ctx.restore();
  }
}

// Background Floating Sakura Petals Class (Drifts Downwards)
class FloatingSakura {
  constructor() {
    this.reset();
    this.y = Math.random() * canvas.height; // Random starting height initially
  }

  reset() {
    this.x = Math.random() * canvas.width;
    this.y = -20 - Math.random() * 50;
    this.size = Math.random() * 12 + 6;
    this.speedY = Math.random() * 1.2 + 0.8; // Falls down
    this.speedX = Math.random() * 0.4 + 0.1; // Drifts slightly right
    this.sway = Math.random() * 0.02;
    this.swayCount = Math.random() * 100;
    this.rotation = Math.random() * 360;
    this.rotSpeed = Math.random() * 2 - 1;
    // Sakura soft pink colors
    const colors = ['#FFB7C5', '#FFC0CB', '#FAAFBE', '#F8BBD0', '#FFD8E1'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
    this.alpha = Math.random() * 0.5 + 0.3;
  }

  update() {
    this.y += this.speedY;
    this.swayCount += this.sway;
    this.x += Math.sin(this.swayCount) * 0.8 + this.speedX; // sway + wind drift
    this.rotation += this.rotSpeed;
    
    // Reset if it goes off bottom or sides
    if (this.y > canvas.height + 20 || this.x > canvas.width + 20) {
      this.reset();
    }
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;
    
    // Draw cute sakura petal shape
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-this.size/2, -this.size/2, -this.size/2, this.size/2, 0, this.size);
    ctx.bezierCurveTo(this.size/2, this.size/2, this.size/2, -this.size/2, 0, 0);
    ctx.fill();
    
    ctx.restore();
  }
}

let floatingSakuras = [];

function initFloatingSakuras() {
  floatingSakuras = [];
  const count = Math.min(30, Math.floor(window.innerWidth / 30));
  for (let i = 0; i < count; i++) {
    floatingSakuras.push(new FloatingSakura());
  }
}
initFloatingSakuras();

// Initialize floating hearts
function initFloatingHearts() {
  floatingHearts = [];
  const count = Math.min(25, Math.floor(window.innerWidth / 40));
  for (let i = 0; i < count; i++) {
    floatingHearts.push(new FloatingHeart());
  }
}
initFloatingHearts();

// Spawn particles on click/tap
function spawnParticles(x, y, count = 12, type = 'heart') {
  const colors = ['#FF4081', '#FF80AB', '#F50057', '#E040FB', '#CE93D8', '#FF8A80'];
  for (let i = 0; i < count; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    particles.push(new Particle(x, y, color, type));
  }
}

// Spawns firework explosions
function spawnFireworks(x, y) {
  const colors = ['#FF4081', '#FFF', '#FFFF8D', '#EA80FC', '#8C9EFF', '#A7FFEB', '#FF8A80'];
  for (let i = 0; i < 30; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    const p = new Particle(x, y, color, Math.random() > 0.5 ? 'sparkle' : 'circle');
    p.speedY = Math.random() * -10 - 2;
    p.speedX = Math.random() * 12 - 6;
    p.gravity = 0.2;
    particles.push(p);
  }
}

// Loop animations
function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Update & Draw Floating Hearts
  floatingHearts.forEach(heart => {
    heart.update();
    heart.draw();
  });

  // Update & Draw Floating Sakura Petals
  floatingSakuras.forEach(sakura => {
    sakura.update();
    sakura.draw();
  });

  // Update & Draw Interactive Particles
  particles.forEach((p, idx) => {
    p.update();
    p.draw();
    if (p.alpha <= 0) {
      particles.splice(idx, 1);
    }
  });

  // Update Pet Characters (Cat & Dog)
  if (window.pets) {
    window.pets.forEach(pet => pet.update());
  }

  requestAnimationFrame(animate);
}
animate();

// Document Global Click Particle Emitter
document.addEventListener('click', (e) => {
  // Spawn a small burst on click
  if (e.target.tagName !== 'BUTTON' && !e.target.closest('.draggable-item')) {
    spawnParticles(e.clientX, e.clientY, 6, Math.random() > 0.3 ? 'heart' : 'sparkle');
  }
});

// --- AUDIO INTERACTIVITY CONTROL ---
const soundToggle = document.getElementById('soundToggle');
const soundControl = document.getElementById('soundControl');

soundToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  state.isSoundMuted = !state.isSoundMuted;
  
  if (state.isSoundMuted) {
    stopBgMusic();
  } else {
    initAudio();
    startBgMusic();
  }
});

// --- INTRO SCENE & LANDING PAGE ---
const introScene = document.getElementById('introScene');
const introNextBtn = document.getElementById('introNextBtn');
const envelope = document.getElementById('envelope');
const openBtn = document.getElementById('openBtn');
const landingPage = document.getElementById('landingPage');
const mainApp = document.getElementById('mainApp');

if (introNextBtn) {
  introNextBtn.addEventListener('click', () => {
    initAudio();
    startBgMusic();
    sounds.reaction();
    introScene.classList.add('fade-out');
    setTimeout(() => {
      introScene.classList.add('hidden');
    }, 800);
  });
}

function triggerOpenEnvelope() {
  if (envelope.classList.contains('open')) return;
  
  initAudio();
  startBgMusic();
  sounds.openEnvelope();
  
  envelope.classList.add('open');
  
  // Confetti explosion from envelope position
  const rect = envelope.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  
  setTimeout(() => {
    spawnParticles(x, y - 50, 40, 'heart');
    spawnParticles(x, y - 50, 20, 'sparkle');
  }, 400);

  // Transition to main site after a small delay
  setTimeout(() => {
    landingPage.classList.add('fade-out');
    mainApp.classList.remove('hidden');
    soundControl.classList.remove('hidden');
    
    // Smooth scroll to top of mainApp
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    setTimeout(() => {
      landingPage.classList.add('hidden');
      // Initialize flying hearts for Game #1
      spawnFlyingHeart();
      spawnFlyingHeart();
      spawnFlyingHeart();
    }, 800);
  }, 2200);
}

openBtn.addEventListener('click', triggerOpenEnvelope);
envelope.addEventListener('click', triggerOpenEnvelope);

// --- MINI GAME #1: CATCH MY HEART ---
const game1Area = document.getElementById('game1Area');
const heartCount = document.getElementById('heartCount');
const game1CompleteMsg = document.getElementById('game1CompleteMsg');
const thingsILoveSection = document.getElementById('thingsILoveSection');
const wheelSection = document.getElementById('wheelSection');

const heartMessages = [
  "Em rất tự hào về anh! ❤️",
  "Mình cùng nhau cố gắng nhé! 🌟",
  "Mong anh luôn tự hào về em! 💕",
  "Em thương anh nhiều lắm ông già 🐻",
  "Hôm nay anh là số 1! 👑",
  "Chúng mình đã vượt qua bao khó khăn ✨",
  "Yêu Minh béo nhất trần đời! 😘",
  "Anh là niềm tự hào của em! 🏆",
  "Hãy luôn đồng hành cùng nhau nha! 🌸",
  "Mỗi ngày bên anh đều rất quý giá! 💋"
];

function spawnFlyingHeart() {
  if (state.game1Completed) return;

  const heart = document.createElement('div');
  heart.className = 'flying-heart';
  heart.textContent = '❤️';
  
  // Random start coordinates inside area
  const areaWidth = game1Area.clientWidth - 40;
  const areaHeight = game1Area.clientHeight - 45;
  
  heart.style.left = Math.random() * areaWidth + 'px';
  heart.style.top = Math.random() * areaHeight + 'px';
  
  // Set random animation delay/speed
  heart.style.animationDelay = Math.random() * 2 + 's';
  heart.style.animationDuration = (Math.random() * 2 + 3) + 's';
  
  // Store custom velocities for JS-based bounce movements
  let vx = (Math.random() * 3 + 1.5) * (Math.random() > 0.5 ? 1 : -1);
  let vy = (Math.random() * 3 + 1.5) * (Math.random() > 0.5 ? 1 : -1);
  
  let posX = parseFloat(heart.style.left);
  let posY = parseFloat(heart.style.top);
  
  let animationFrameId;
  
  function updatePosition() {
    if (state.game1Completed) {
      heart.remove();
      return;
    }
    
    posX += vx;
    posY += vy;
    
    // Bounds check and bounce
    const currentAreaWidth = game1Area.clientWidth - 40;
    const currentAreaHeight = game1Area.clientHeight - 45;
    
    if (posX <= 0) { posX = 0; vx *= -1; }
    if (posX >= currentAreaWidth) { posX = currentAreaWidth; vx *= -1; }
    if (posY <= 0) { posY = 0; vy *= -1; }
    if (posY >= currentAreaHeight) { posY = currentAreaHeight; vy *= -1; }
    
    heart.style.left = posX + 'px';
    heart.style.top = posY + 'px';
    
    animationFrameId = requestAnimationFrame(updatePosition);
  }
  
  // Click Handler
  heart.addEventListener('click', (e) => {
    e.stopPropagation();
    cancelAnimationFrame(animationFrameId);
    
    // Sound FX
    sounds.catchHeart();
    
    // Particles
    const rect = heart.getBoundingClientRect();
    spawnParticles(rect.left + 15, rect.top + 15, 10, 'heart');
    
    // Cute message bubble
    const msgIndex = state.game1HeartsCaught % heartMessages.length;
    const popup = document.createElement('div');
    popup.className = 'heart-popup-msg';
    popup.textContent = heartMessages[msgIndex];
    popup.style.left = posX + 20 + 'px';
    popup.style.top = posY + 'px';
    game1Area.appendChild(popup);
    
    // Remove bubble after animation ends
    setTimeout(() => popup.remove(), 1500);
    
    // Increment count
    state.game1HeartsCaught++;
    heartCount.textContent = state.game1HeartsCaught;
    
    // Remove heart
    heart.remove();
    
    // Check win condition
    if (state.game1HeartsCaught >= 10) {
      triggerGame1Win();
    } else {
      // Spawn replacements to keep 3 active
      spawnFlyingHeart();
    }
  });

  game1Area.appendChild(heart);
  animationFrameId = requestAnimationFrame(updatePosition);
}

function triggerGame1Win() {
  state.game1Completed = true;
  
  // Play fanfares
  sounds.spinComplete();
  
  // Particle explosion
  const rect = game1Area.getBoundingClientRect();
  spawnFireworks(rect.left + rect.width/2, rect.top + rect.height/2);
  
  // Remove instructions
  const instruction = game1Area.querySelector('.game-instruction');
  if (instruction) instruction.remove();
  
  // Hide flying hearts and show success message
  game1Area.innerHTML = "<div style='display:flex; justify-content:center; align-items:center; height:100%; font-size:4rem; animation:pulse 1s infinite;'>💖💖💖</div>";
  game1CompleteMsg.classList.remove('hidden');
  
  // Unlock Section 2 (Things I Love) and Vòng quay
  thingsILoveSection.classList.remove('locked');
  thingsILoveSection.querySelector('.lock-overlay').remove();
  
  wheelSection.classList.remove('locked');
  wheelSection.querySelector('.lock-overlay').remove();
  
  // Unlock next steps in layout smoothly
  setTimeout(() => {
    thingsILoveSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 1000);
}

// --- SECTION: THINGS I LOVE ABOUT YOU (FLIP CARDS) ---
const flipCards = document.querySelectorAll('.flip-card');
flipCards.forEach(card => {
  card.addEventListener('click', () => {
    sounds.cardFlip();
    card.classList.toggle('flipped');
    
    const rect = card.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 8, 'sparkle');
  });
});

// --- WHEEL: 100 REASONS WHY I LOVE YOU ---
const wheel = document.getElementById('wheel');
const spinBtn = document.getElementById('spinBtn');
const spinResult = document.getElementById('spinResult');
const reasonText = document.getElementById('reasonText');
const game2Section = document.getElementById('game2Section');

const reasons = [
  "Vì em luôn tự hào về anh! ❤️",
  "Vì anh luôn cố gắng vì hai đứa 🌟",
  "Vì anh là chỗ dựa của em 🧸",
  "Vì em rất muốn anh tự hào về em 💕",
  "Vì cách anh yêu thương em 😘",
  "Vì chúng mình cùng nhau cố gắng 💪",
  "Vì nụ cười đáng yêu của ông già 😄",
  "Vì anh là Minh béo của em! 🐻"
];

const colors = [
  '#FFC0CB', // Baby pink
  '#E1BEE7', // Pastel purple
  '#FF80AB', // Rosy pink
  '#FFF9C4', // Soft yellow
  '#C8E6C9', // Soft green
  '#B2EBF2', // Soft blue
  '#FFCC80', // Soft orange
  '#F8BBD0'  // Soft rose
];

// Initialize wheel segments
reasons.forEach((reason, index) => {
  const angle = 360 / reasons.length;
  const rotateDeg = angle * index;
  
  const segment = document.createElement('div');
  segment.className = 'wheel-segment';
  // Standard CSS segment slice clipping using transform
  segment.style.transform = `rotate(${rotateDeg}deg) skewY(${90 - angle}deg)`;
  segment.style.background = colors[index];
  
  const content = document.createElement('div');
  content.className = 'wheel-segment-content';
  content.textContent = reason.length > 18 ? reason.substring(0, 15) + '...' : reason;
  // Rotate it back to be readable
  content.style.transform = `skewY(-${90 - angle}deg) rotate(${angle / 2}deg) translate(20px, 20px)`;
  
  segment.appendChild(content);
  wheel.appendChild(segment);
});

let currentWheelRotation = 0;
let isSpinning = false;

spinBtn.addEventListener('click', () => {
  if (isSpinning) return;
  
  isSpinning = true;
  sounds.spinWheel();
  
  // Extra spins + random angle
  const spins = 5 + Math.floor(Math.random() * 3); // 5 to 7 full rotations
  const segmentAngle = 360 / reasons.length;
  const targetIndex = Math.floor(Math.random() * reasons.length);
  
  // Calculate rotation angle to align pointer 👇 (pointer is at top 270deg, we need to subtract the target segment angle offset)
  const targetAngle = 270 - (targetIndex * segmentAngle) - (segmentAngle / 2);
  const rotation = (spins * 360) + targetAngle;
  
  currentWheelRotation = rotation;
  wheel.style.transform = `rotate(${currentWheelRotation}deg)`;
  
  setTimeout(() => {
    isSpinning = false;
    sounds.spinComplete();
    
    // Confetti
    const rect = wheel.getBoundingClientRect();
    spawnParticles(rect.left + rect.width/2, rect.top + rect.height/2, 20, 'sparkle');
    
    // Display result bubble
    reasonText.textContent = reasons[targetIndex];
    spinResult.classList.remove('hidden');
    
    // Unlock Mini Game 2 (Treasure Hunt)
    if (!state.wheelSpun) {
      state.wheelSpun = true;
      game2Section.classList.remove('locked');
      game2Section.querySelector('.lock-overlay').remove();
      
      // Initialize sorting photos
      initPhotoSorting();
    }
  }, 6000); // Wait for transition duration of 6s
});

// --- MINI GAME #2: TREASURE HUNT ---
const dragCake = document.getElementById('dragCake');
const dropTable = document.getElementById('dropTable');
const dragHeartPiece = document.getElementById('dragHeartPiece');
const dropHeartTarget = document.getElementById('dropHeartTarget');
const verifySortBtn = document.getElementById('verifySortBtn');
const chestReveal = document.getElementById('chestReveal');
const treasureChest = document.getElementById('treasureChest');
const openChestBtn = document.getElementById('openChestBtn');
const timelineSection = document.getElementById('timelineSection');

// DRAG AND DROP MOUSE EVENTS
function setupDraggable(dragEl, dropEl, onSuccess) {
  dragEl.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', e.target.id);
    dragEl.style.transform = 'scale(1.2)';
  });
  
  dragEl.addEventListener('dragend', () => {
    dragEl.style.transform = '';
  });
  
  dropEl.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  
  dropEl.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dropEl.classList.add('hovered');
  });
  
  dropEl.addEventListener('dragleave', () => {
    dropEl.classList.remove('hovered');
  });
  
  dropEl.addEventListener('drop', (e) => {
    e.preventDefault();
    dropEl.classList.remove('hovered');
    
    const dragId = e.dataTransfer.getData('text/plain');
    if (dragId === dragEl.id) {
      onSuccess();
    } else {
      sounds.dragFail();
    }
  });

  // TOUCH SUPPORT FOR MOBILE SCREENS
  dragEl.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    dragEl.style.position = 'fixed';
    dragEl.style.zIndex = '9999';
    dragEl.style.transform = 'scale(1.3)';
    moveAt(touch.clientX, touch.clientY);
  });

  function moveAt(clientX, clientY) {
    dragEl.style.left = clientX - 30 + 'px';
    dragEl.style.top = clientY - 30 + 'px';
  }

  dragEl.addEventListener('touchmove', (e) => {
    e.preventDefault(); // Stop screen scrolling during dragging
    const touch = e.touches[0];
    moveAt(touch.clientX, touch.clientY);
    
    // Check if dragging over the drop element
    const dropRect = dropEl.getBoundingClientRect();
    if (
      touch.clientX >= dropRect.left &&
      touch.clientX <= dropRect.right &&
      touch.clientY >= dropRect.top &&
      touch.clientY <= dropRect.bottom
    ) {
      dropEl.classList.add('hovered');
    } else {
      dropEl.classList.remove('hovered');
    }
  });

  dragEl.addEventListener('touchend', (e) => {
    dragEl.style.position = '';
    dragEl.style.left = '';
    dragEl.style.top = '';
    dragEl.style.zIndex = '';
    dragEl.style.transform = '';
    
    dropEl.classList.remove('hovered');
    
    // Check final coordinates relative to drop zone
    const touch = e.changedTouches[0];
    const dropRect = dropEl.getBoundingClientRect();
    
    if (
      touch.clientX >= dropRect.left &&
      touch.clientX <= dropRect.right &&
      touch.clientY >= dropRect.top &&
      touch.clientY <= dropRect.bottom
    ) {
      onSuccess();
    } else {
      sounds.dragFail();
    }
  });
}

// Challenge 1 Success
setupDraggable(dragCake, dropTable, () => {
  sounds.dragSuccess();
  
  const rect = dropTable.getBoundingClientRect();
  spawnParticles(rect.left + rect.width/2, rect.top + rect.height/2, 15, 'heart');
  
  // Highlight completed tab
  document.querySelector('.tab-dot[data-step="1"]').classList.add('completed');
  document.querySelector('.tab-dot[data-step="1"]').classList.remove('active');
  document.querySelector('.tab-dot[data-step="2"]').classList.add('active');
  
  // Switch visual tab
  document.getElementById('step1').classList.remove('active');
  document.getElementById('step2').classList.add('active');
  state.game2ActiveStep = 2;
});

// Challenge 2 Success
setupDraggable(dragHeartPiece, dropHeartTarget, () => {
  sounds.dragSuccess();
  
  const rect = dropHeartTarget.getBoundingClientRect();
  spawnParticles(rect.left + rect.width/2, rect.top + rect.height/2, 15, 'heart');
  
  // Highlight completed tab
  document.querySelector('.tab-dot[data-step="2"]').classList.add('completed');
  document.querySelector('.tab-dot[data-step="2"]').classList.remove('active');
  document.querySelector('.tab-dot[data-step="3"]').classList.add('active');
  
  // Switch visual tab
  document.getElementById('step2').classList.remove('active');
  document.getElementById('step3').classList.add('active');
  state.game2ActiveStep = 3;
});

// Challenge 3: Photo Sorting Setup
const photoItems = document.getElementById('photoItems');
// Photos data, ID 1 is First meeting, ID 2 is Cute memory, ID 3 is Birthday
const photosData = [
  { id: 2, title: "Kỷ niệm 🥤", src: "assets/cute_memory.png" },
  { id: 1, title: "Gặp gỡ 🌸", src: "assets/first_meeting.png" },
  { id: 3, title: "Sinh nhật 🎂", src: "assets/birthday_celebration.png" }
];

function initPhotoSorting() {
  photoItems.innerHTML = '';
  // Shuffle photo positions (non-correct order initially)
  const shuffled = [...photosData];
  
  shuffled.forEach(photo => {
    const cardWrapper = document.createElement('div');
    cardWrapper.className = 'sortable-photo-wrapper';
    cardWrapper.dataset.id = photo.id;
    cardWrapper.setAttribute('draggable', 'true');
    
    cardWrapper.innerHTML = `
      <div class="photo-card-mini">
        <img src="${photo.src}" alt="${photo.title}">
        <span>${photo.title}</span>
      </div>
    `;
    
    // Add Click to swap logic for mobile/desktop ease
    cardWrapper.addEventListener('click', () => {
      sounds.cardFlip();
      const currentlySelected = photoItems.querySelector('.sortable-photo-wrapper.selected');
      if (currentlySelected) {
        if (currentlySelected === cardWrapper) {
          cardWrapper.classList.remove('selected');
        } else {
          // Swap nodes in DOM
          const nextNode = cardWrapper.nextSibling;
          const prevNode = currentlySelected.nextSibling;
          
          if (nextNode === currentlySelected) {
            photoItems.insertBefore(currentlySelected, cardWrapper);
          } else if (prevNode === cardWrapper) {
            photoItems.insertBefore(cardWrapper, currentlySelected);
          } else {
            const parent = photoItems;
            const temp = document.createElement('div');
            parent.insertBefore(temp, cardWrapper);
            parent.insertBefore(cardWrapper, currentlySelected);
            parent.insertBefore(currentlySelected, temp);
            temp.remove();
          }
          currentlySelected.classList.remove('selected');
          
          // Micro burst
          const rect = cardWrapper.getBoundingClientRect();
          spawnParticles(rect.left + rect.width/2, rect.top + rect.height/2, 4, 'sparkle');
        }
      } else {
        cardWrapper.classList.add('selected');
      }
    });

    // DRAG SORTING FOR PC
    cardWrapper.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', photo.id);
      cardWrapper.classList.add('selected');
    });

    cardWrapper.addEventListener('dragend', () => {
      cardWrapper.classList.remove('selected');
    });

    photoItems.appendChild(cardWrapper);
  });

  // Setup drag over listeners on container
  photoItems.addEventListener('dragover', (e) => {
    e.preventDefault();
    const draggingEl = photoItems.querySelector('.selected');
    if (!draggingEl) return;
    
    const siblings = [...photoItems.querySelectorAll('.sortable-photo-wrapper:not(.selected)')];
    const nextSibling = siblings.find(sibling => {
      const box = sibling.getBoundingClientRect();
      return e.clientX <= box.left + box.width / 2;
    });
    
    photoItems.insertBefore(draggingEl, nextSibling);
  });
}

// Verification button
verifySortBtn.addEventListener('click', () => {
  const currentOrder = [...photoItems.querySelectorAll('.sortable-photo-wrapper')].map(el => parseInt(el.dataset.id));
  
  // Correct order is [1, 2, 3] (First meeting -> Cute memory -> Birthday)
  if (currentOrder[0] === 1 && currentOrder[1] === 2 && currentOrder[2] === 3) {
    sounds.dragSuccess();
    
    // Confetti
    const rect = verifySortBtn.getBoundingClientRect();
    spawnParticles(rect.left + rect.width/2, rect.top + rect.height/2, 25, 'heart');
    
    document.querySelector('.tab-dot[data-step="3"]').classList.add('completed');
    document.querySelector('.tab-dot[data-step="3"]').classList.remove('active');
    
    // Hide sorting area and show treasure chest
    document.getElementById('step3').style.display = 'none';
    document.querySelector('.tabs-indicator').style.display = 'none';
    document.querySelector('.hunt-intro').textContent = '🎉 Tuyệt vời! Bạn đã mở khóa rương kho báu mật rồi!';
    chestReveal.classList.remove('hidden');
  } else {
    sounds.dragFail();
    // Shake effect
    photoItems.style.animation = 'shake 0.5s ease';
    setTimeout(() => {
      photoItems.style.animation = '';
    }, 500);
  }
});

// CSS shake keyframe dynamic addition
const styleSheet = document.createElement("style");
styleSheet.innerText = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-8px); }
    40%, 80% { transform: translateX(8px); }
  }
`;
document.head.appendChild(styleSheet);

// Chest opening
openChestBtn.addEventListener('click', () => {
  sounds.chestOpen();
  treasureChest.textContent = '🔓';
  
  // Confetti
  const rect = treasureChest.getBoundingClientRect();
  spawnFireworks(rect.left + 50, rect.top + 50);

  setTimeout(() => {
    chestReveal.style.display = 'none';
    document.querySelector('.hunt-card').innerHTML = `
      <div style="text-align:center; padding: 20px;">
        <h3 style="font-size:1.5rem; color:#66BB6A;">🔓 Kho báu đã mở!</h3>
        <p style="margin-top: 10px;">Lịch trình sinh nhật chữa lành chi tiết đã hiện ra ngay bên dưới 👇</p>
      </div>
    `;
    
    // Unlock Timeline
    timelineSection.classList.remove('locked');
    timelineSection.classList.remove('hidden-timeline');
    
    // Populate Gallery photos with correct files
    document.getElementById('galImg1').src = 'assets/first_meeting.png';
    document.getElementById('galImg2').src = 'assets/cute_memory.png';
    document.getElementById('galImg3').src = 'assets/birthday_celebration.png';
    
    setTimeout(() => {
      timelineSection.scrollIntoView({ behavior: 'smooth' });
    }, 500);
  }, 1200);
});

// --- TIMELINE INTERACTIVE ACCORDIONS ---
const timelineItems = document.querySelectorAll('.timeline-item');
timelineItems.forEach((item, idx) => {
  const content = item.querySelector('.timeline-content');
  content.addEventListener('click', () => {
    sounds.cardFlip();
    const isExpanded = content.classList.contains('expanded');
    
    // Close other items
    timelineItems.forEach(other => {
      other.querySelector('.timeline-content').classList.remove('expanded');
    });
    
    if (!isExpanded) {
      content.classList.add('expanded');
      state.openedTimelineItems.add(idx);
      
      const rect = content.getBoundingClientRect();
      spawnParticles(rect.left + 30, rect.top + 20, 8, 'heart');
      
      // Check if user has read enough timeline to unlock Gallery and Love Meter
      if (state.openedTimelineItems.size >= 3) {
        unlockGalleryAndMeter();
      }
    }
  });
});

function unlockGalleryAndMeter() {
  const gallery = document.getElementById('gallerySection');
  const meter = document.getElementById('loveMeterSection');
  
  if (gallery.classList.contains('locked')) {
    gallery.classList.remove('locked');
    gallery.querySelector('.lock-overlay').remove();
    
    meter.classList.remove('locked');
    meter.querySelector('.lock-overlay').remove();
    
    // Micro sound to notify user
    setTimeout(() => {
      sounds.reaction();
    }, 300);
  }
}

// --- POLAROID REACTIONS ---
const polaroids = document.querySelectorAll('.polaroid-photo');
polaroids.forEach((photo, idx) => {
  photo.addEventListener('click', () => {
    sounds.reaction();
    const countEl = photo.querySelector('.react-count');
    let count = parseInt(countEl.textContent);
    count++;
    countEl.textContent = count;
    
    const rect = photo.getBoundingClientRect();
    spawnParticles(rect.left + rect.width/2, rect.top + 30, 8, 'heart');
  });
});

// --- LOVE METER ---
const measureBtn = document.getElementById('measureBtn');
const meterBar = document.getElementById('meterBar');
const meterVal = document.getElementById('meterVal');
const finalSection = document.getElementById('finalSection');

measureBtn.addEventListener('click', () => {
  if (state.loveMeterActivated) return;
  state.loveMeterActivated = true;
  
  sounds.loveExplode();
  
  let currentPercentage = 0;
  const totalSteps = 100;
  const duration = 2500; // 2.5 seconds
  const stepTime = duration / totalSteps;
  
  const interval = setInterval(() => {
    currentPercentage += 1;
    if (currentPercentage <= 100) {
      meterBar.style.width = currentPercentage + '%';
      meterVal.textContent = currentPercentage + '%';
      
      // Shake slightly
      document.querySelector('.meter-card').style.transform = `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)`;
    } else {
      clearInterval(interval);
      
      // Overflow to infinity
      sounds.kissReveal();
      meterVal.textContent = '999,999,999,999,999,999%';
      meterBar.style.width = '100%';
      meterBar.style.background = 'linear-gradient(90deg, #FF1744 0%, #FF4081 100%)';
      document.querySelector('.meter-card').style.transform = '';
      
      // Giant explosion of hearts
      const rect = measureBtn.getBoundingClientRect();
      spawnFireworks(rect.left + rect.width/2, rect.top - 20);
      spawnParticles(rect.left + rect.width/2, rect.top - 20, 30, 'heart');
      
      // Unlock Final section
      setTimeout(() => {
        finalSection.classList.remove('locked');
        finalSection.querySelector('.lock-overlay').remove();
        finalSection.scrollIntoView({ behavior: 'smooth' });
      }, 1000);
    }
  }, stepTime);
});

// --- FINAL SECTION: KISS BUTTON & SHOWER ---
const kissBtn = document.getElementById('kissBtn');
const finalMessage = document.getElementById('finalMessage');

let kissClickCount = 0;

kissBtn.addEventListener('click', (e) => {
  sounds.kissReveal();
  kissClickCount++;
  
  // Show romantic message
  finalMessage.classList.remove('hidden');
  
  // Particle firework show
  const rect = kissBtn.getBoundingClientRect();
  const x = rect.left + rect.width/2;
  const y = rect.top + rect.height/2;
  
  // Multiple bursts
  spawnFireworks(x, y - 50);
  spawnParticles(x, y - 50, 40, 'heart');
  
  // Random extra fireworks across screen
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      const rx = Math.random() * window.innerWidth;
      const ry = Math.random() * (window.innerHeight * 0.7);
      sounds.reaction();
      spawnFireworks(rx, ry);
      spawnParticles(rx, ry, 15, 'heart');
    }, i * 300 + 200);
  }
  
  // Shake button dynamically
  kissBtn.style.transform = 'scale(1.15)';
  setTimeout(() => {
    kissBtn.style.transform = '';
  }, 200);
});

// --- PET CONTROLLER CLASS & INITIALIZATION ---
class PetController {
  constructor(elementId, type) {
    this.element = document.getElementById(elementId);
    if (!this.element) return;
    this.type = type; // 'cat' or 'dog'
    this.bubble = this.element.querySelector('.bubble');
    
    // Position state
    this.x = Math.random() * (window.innerWidth - 100);
    this.y = 10; // offset bottom in px
    this.speed = Math.random() * 0.8 + 0.6; // walk speed
    this.direction = Math.random() > 0.5 ? 1 : -1;
    this.state = 'walking'; // 'walking', 'idle', 'jumping'
    this.timer = Math.random() * 3000 + 2000;
    
    this.element.style.left = this.x + 'px';
    this.updateClass();
    
    // Jump physics
    this.vy = 0;
    this.gravity = 0.4;
    
    // Event listeners
    this.element.addEventListener('click', (e) => {
      e.stopPropagation();
      this.triggerInteraction();
    });
  }
  
  updateClass() {
    this.element.classList.remove('walking', 'idle');
    if (this.state === 'walking') {
      this.element.classList.add('walking');
    } else if (this.state === 'idle') {
      this.element.classList.add('idle');
    }
  }
  
  triggerInteraction() {
    // Jump high
    if (this.vy === 0) {
      this.vy = 8.5; // upward velocity
      this.state = 'jumping';
      this.updateClass();
      
      // Play a sound
      if (this.type === 'cat') {
        sounds.reaction();
      } else {
        sounds.catchHeart();
      }
      
      // Show bubble text
      const bubbleTexts = this.type === 'cat' 
        ? ['Meo meo~ ❤️', 'Yêu anh Minh béo! 🐾', 'Ngoan lắm nha~ 🥰', 'Chụt chụt~ 💋', 'Em rất tự hào về anh! 🌸'] 
        : ['Gâu gâu! 🐶', 'Minh béo đẹp trai! 🐻', 'Hóng đi chơi~ 🚶‍♂️', 'Ăn tối thôi anh! 🍣', 'Chúng mình cùng cố gắng nhé! 💕'];
      
      const randomText = bubbleTexts[Math.floor(Math.random() * bubbleTexts.length)];
      this.bubble.textContent = randomText;
      this.bubble.classList.remove('hidden');
      
      // Hide bubble after 2.5s
      if (this.bubbleTimeout) clearTimeout(this.bubbleTimeout);
      this.bubbleTimeout = setTimeout(() => {
        this.bubble.classList.add('hidden');
      }, 2500);
      
      // Emit hearts
      const rect = this.element.getBoundingClientRect();
      spawnParticles(rect.left + rect.width / 2, rect.top, 8, 'heart');
    }
  }
  
  update() {
    const width = window.innerWidth;
    
    // Physics for jumping
    if (this.state === 'jumping' || this.y > 10 || this.vy !== 0) {
      this.y += this.vy;
      this.vy -= this.gravity;
      
      if (this.y <= 10) {
        this.y = 10;
        this.vy = 0;
        this.state = 'walking';
        this.updateClass();
      }
      this.element.style.bottom = this.y + 'px';
    }
    
    // State machine logic
    this.timer -= 16.7; // Approx ms per frame (60fps)
    if (this.timer <= 0) {
      if (this.state === 'walking') {
        if (Math.random() > 0.4) {
          this.state = 'idle';
          this.timer = Math.random() * 2000 + 1000; // idle for 1-3s
        } else {
          this.timer = Math.random() * 4000 + 2000; // keep walking
          this.direction = Math.random() > 0.5 ? 1 : -1;
        }
      } else if (this.state === 'idle') {
        this.state = 'walking';
        this.timer = Math.random() * 5000 + 3000; // walk for 3-8s
        this.direction = Math.random() > 0.5 ? 1 : -1;
      }
      this.updateClass();
    }
    
    // Movement logic
    if (this.state === 'walking') {
      this.x += this.speed * this.direction;
      
      // Flip graphic based on direction
      if (this.direction === 1) {
        this.element.style.transform = 'scaleX(1)';
      } else {
        this.element.style.transform = 'scaleX(-1)';
      }
      
      // Boundary collision
      if (this.x < 10) {
        this.x = 10;
        this.direction = 1;
      } else if (this.x > width - 80) {
        this.x = width - 80;
        this.direction = -1;
      }
      
      this.element.style.left = this.x + 'px';
    }
    
    // Random tiny jumps while walking
    if (this.state === 'walking' && Math.random() < 0.003 && this.vy === 0) {
      this.vy = Math.random() * 3 + 3; // small hop
    }
  }
}

// Initialize Pets
window.addEventListener('DOMContentLoaded', () => {
  window.pets = [
    new PetController('petCat', 'cat'),
    new PetController('petDog', 'dog')
  ];
});
