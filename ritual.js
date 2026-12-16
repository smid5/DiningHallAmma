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
  status.textContent = `Demo offering: ${formatted}${suggestion ? ' · Dessert suggestion: ' + suggestion : ''}.`;
});

// Play a rendered bronze bell recording, not a persistent AudioContext.
// A fresh media element on every click recovers from stale playback state.
const bellBtn = document.getElementById('bellBtn');
const bellStatus = document.getElementById('bellStatus');
const bellUrl = new URL('bell.wav', document.baseURI).href;
let bellAudio = null;
let playbackTimer;

bellBtn.addEventListener('click', () => {
  clearTimeout(playbackTimer);
  const previous = bellAudio;
  const audio = new Audio(bellUrl);
  bellAudio = audio;
  audio.preload = 'auto';
  bellStatus.textContent = '';
  if (previous) {
    previous.pause();
    previous.removeAttribute('src');
    previous.load();
  }

  function failed(error) {
    if (bellAudio !== audio) return;
    clearTimeout(playbackTimer);
    console.warn('Bell playback failed:', error);
    bellStatus.textContent = 'The bell could not play. Please click again and check your browser audio settings.';
  }

  audio.addEventListener('playing', () => {
    if (bellAudio !== audio) return;
    clearTimeout(playbackTimer);
    bellStatus.textContent = '';
  });
  audio.addEventListener('error', () => failed(audio.error));
  // A stalled load must not leave the button permanently unresponsive.
  playbackTimer = setTimeout(() => {
    if (bellAudio !== audio) return;
    audio.pause();
    failed(new Error('Playback did not start in time'));
  }, 8000);

  try {
    // Call play directly in the user gesture; do not await anything first.
    const playback = audio.play();
    if (playback) playback.catch(failed);
  } catch (error) {
    failed(error);
  }
});
