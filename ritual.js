"use strict";

const thali = document.getElementById('thali');
const lampBtn = document.getElementById('lampBtn');
const lampLabel = document.getElementById('lampLabel');

lampBtn.addEventListener('click', () => {
  const on = lampBtn.getAttribute('aria-pressed') !== 'true';
  lampBtn.setAttribute('aria-pressed', String(on));
  lampBtn.classList.toggle('lit', on);
  document.body.classList.toggle('lit', on);
  thali.classList.toggle('glow', on);
  lampLabel.textContent = on ? 'Lamp is lit' : 'Light the lamp';
});

// Prasad: a demo by default. No payment or submission without an approved endpoint.
const dialog = document.getElementById('prasadDialog');
const donateBtn = document.getElementById('donateBtn');
const donationForm = document.getElementById('donationForm');
const status = document.getElementById('donationStatus');
let endpoint = '';
try {
  const configured = window.AMMA_CONFIG?.donationEndpoint?.trim();
  if (configured) {
    const url = new URL(configured, window.location.href);
    if (url.protocol === 'https:') endpoint = url.href;
  }
} catch (error) {
  console.error('Invalid donation endpoint:', error);
}
if (endpoint) {
  donationForm.action = endpoint;
  document.getElementById('donationSubmit').textContent = 'Continue to secure donation';
  document.getElementById('donationNotice').textContent = 'You will continue to the approved donation checkout. No payment details are collected on this page.';
}
donateBtn.addEventListener('click', () => {
  status.textContent = '';
  dialog.showModal();
});
document.getElementById('closePrasad').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => donateBtn.focus());
donationForm.addEventListener('submit', event => {
  if (endpoint) return; // approved backend handles checkout and suggestions
  event.preventDefault();
  const amount = Number(document.getElementById('amount').value);
  const formatted = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(amount);
  const suggestion = document.getElementById('desserts').value.trim();
  status.textContent = `Demo offering: ${formatted}${suggestion ? ' · Dessert suggestion: ' + suggestion : ''}. No money was charged and nothing was submitted.`;
});

// Bronze temple bell: strong, fast clapper impacts plus inharmonic metal modes.
// No external sound file or autoplay; a click triggers two uneven strikes.
let ctx, master, impactBuffer;
let lastStrike = -Infinity;
const bellBtn = document.getElementById('bellBtn');
const bellStatus = document.getElementById('bellStatus');

function initializeBell() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) throw new Error('Web Audio is not supported');
  ctx = new AudioContext();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 12;
  compressor.ratio.value = 5;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.16;
  master = ctx.createGain();
  master.gain.value = 0.72;
  master.connect(compressor).connect(ctx.destination);
  const length = Math.ceil(ctx.sampleRate * 0.075);
  impactBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = impactBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
  }
}

function strike(time, strength, detune) {
  // Frequency (Hz), relative strength, ring duration (seconds).
  // Closely spaced modes add the characteristic rough metallic beating.
  const modes = [
    [478, 0.13, 2.1], [791, 0.17, 2.5], [806, 0.11, 1.8],
    [1267, 0.22, 1.65], [1291, 0.12, 1.3], [1835, 0.21, 1.15],
    [2429, 0.18, 0.85], [3093, 0.16, 0.66], [3977, 0.12, 0.48],
    [5140, 0.08, 0.32], [6792, 0.035, 0.19]
  ];
  for (const [frequency, level, decay] of modes) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency * detune;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level * strength, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(level * strength * 0.32, time + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    oscillator.connect(gain).connect(master);
    oscillator.start(time);
    oscillator.stop(time + decay + 0.015);
  }
  // Short, bright bronze-on-metal clapper transient.
  const noise = ctx.createBufferSource();
  noise.buffer = impactBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 3400;
  filter.Q.value = 0.8;
  const hit = ctx.createGain();
  hit.gain.value = 0.65 * strength;
  noise.connect(filter).connect(hit).connect(master);
  noise.start(time);
}

bellBtn.addEventListener('click', async () => {
  try {
    if (!ctx) initializeBell();
    if (ctx.state !== 'running') await ctx.resume();
    // Prevent rapid clicking from stacking large numbers of loud strikes.
    if (ctx.currentTime - lastStrike < 0.55) return;
    lastStrike = ctx.currentTime;
    const now = ctx.currentTime + 0.015;
    strike(now, 1, 1);
    strike(now + 0.21, 0.70, 1.002);
    bellStatus.textContent = '';
  } catch (error) {
    console.error('Bell failed:', error);
    bellStatus.textContent = 'The bell could not play. Check your browser audio settings.';
  }
});
