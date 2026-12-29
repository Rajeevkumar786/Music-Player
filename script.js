const trackTitle = document.getElementById('trackTitle');
const trackArtist = document.getElementById('trackArtist');
const coverWrap = document.getElementById('coverWrap');
const vinylDisc = document.getElementById('vinylDisc');
const eqBars = document.getElementById('eqBars');
const seekBar = document.getElementById('seekBar');
const currentTimeEl = document.getElementById('currentTime');
const durationTimeEl = document.getElementById('durationTime');
const playBtn = document.getElementById('playBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const volumeBar = document.getElementById('volumeBar');
const audioUpload = document.getElementById('audioUpload');
const playlistEl = document.getElementById('playlist');
const localAudio = document.getElementById('localAudio');

const tracks = [
  {
    title: 'Midnight Breeze',
    artist: 'Built-in Lo-Fi Synth',
    type: 'synth',
    duration: 16,
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 55%, #ec4899 100%)',
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23],
  },
  {
    title: 'Neon Horizon',
    artist: 'Built-in Ambient Pulse',
    type: 'synth',
    duration: 16,
    gradient: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 55%, #3b82f6 100%)',
    notes: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 261.63, 246.94],
  },
  {
    title: 'Golden Sunset',
    artist: 'Built-in Chill Arp',
    type: 'synth',
    duration: 16,
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 55%, #a855f7 100%)',
    notes: [293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 369.99, 329.63],
  },
];

let currentIndex = 0;
let isPlaying = false;
let audioCtx = null;
let gainNode = null;
let synthTimer = null;
let progressTimer = null;
let synthElapsed = 0;
let noteStep = 0;

const formatTime = (secs) => {
  const s = Math.max(0, Math.floor(secs || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

const ensureAudioContext = () => {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = Number(volumeBar.value) * 0.25;
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

const playSynthNote = (freq) => {
  ensureAudioContext();
  const osc = audioCtx.createOscillator();
  const env = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0.001, audioCtx.currentTime);
  env.gain.exponentialRampToValueAtTime(0.8, audioCtx.currentTime + 0.06);
  env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.62);
  osc.connect(env);
  env.connect(gainNode);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.65);
};

const stopSynth = () => {
  clearInterval(synthTimer);
  clearInterval(progressTimer);
  synthTimer = null;
  progressTimer = null;
};

const renderPlaylist = () => {
  playlistEl.innerHTML = '';
  tracks.forEach((t, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = idx === currentIndex ? 'playlist-item active' : 'playlist-item';
    btn.innerHTML = `<span>${t.title}</span><span>${t.type === 'local' ? 'Local' : formatTime(t.duration)}</span>`;
    btn.addEventListener('click', () => {
      loadTrack(idx, true);
    });
    playlistEl.appendChild(btn);
  });
};

const syncPlayingUI = () => {
  playBtn.textContent = isPlaying ? '⏸' : '▶';
  vinylDisc.classList.toggle('spinning', isPlaying);
  eqBars.classList.toggle('active', isPlaying);
};

function startPlayback() {
  const track = tracks[currentIndex];
  isPlaying = true;
  syncPlayingUI();

  if (track.type === 'local') {
    stopSynth();
    localAudio.volume = Number(volumeBar.value);
    localAudio.play().catch(() => {
      isPlaying = false;
      syncPlayingUI();
    });
    return;
  }

  localAudio.pause();
  ensureAudioContext();
  playSynthNote(track.notes[noteStep % track.notes.length]);
  noteStep += 1;

  synthTimer = setInterval(() => {
    playSynthNote(track.notes[noteStep % track.notes.length]);
    noteStep += 1;
  }, 500);

  progressTimer = setInterval(() => {
    synthElapsed += 0.25;
    if (synthElapsed >= track.duration) {
      synthElapsed = 0;
      loadTrack((currentIndex + 1) % tracks.length, true);
      return;
    }
    seekBar.value = String((synthElapsed / track.duration) * 100);
    currentTimeEl.textContent = formatTime(synthElapsed);
  }, 250);
}

function pausePlayback() {
  isPlaying = false;
  syncPlayingUI();
  stopSynth();
  localAudio.pause();
}

function loadTrack(index, autoPlay = false) {
  stopSynth();
  localAudio.pause();
  currentIndex = index;
  synthElapsed = 0;
  noteStep = 0;

  const track = tracks[currentIndex];
  trackTitle.textContent = track.title;
  trackArtist.textContent = track.artist;
  coverWrap.style.background = track.gradient;
  seekBar.value = '0';
  currentTimeEl.textContent = '0:00';
  durationTimeEl.textContent = track.type === 'local' ? '--:--' : formatTime(track.duration);

  if (track.type === 'local') {
    localAudio.src = track.url;
  }

  renderPlaylist();
  if (autoPlay) startPlayback();
  else {
    isPlaying = false;
    syncPlayingUI();
  }
}

playBtn.addEventListener('click', () => {
  if (isPlaying) pausePlayback();
  else startPlayback();
});

prevBtn.addEventListener('click', () => {
  loadTrack((currentIndex - 1 + tracks.length) % tracks.length, isPlaying);
});

nextBtn.addEventListener('click', () => {
  loadTrack((currentIndex + 1) % tracks.length, isPlaying);
});

volumeBar.addEventListener('input', () => {
  const v = Number(volumeBar.value);
  localAudio.volume = v;
  if (gainNode) gainNode.gain.value = v * 0.25;
});

seekBar.addEventListener('input', () => {
  const track = tracks[currentIndex];
  const pct = Number(seekBar.value) / 100;
  if (track.type === 'local' && localAudio.duration) {
    localAudio.currentTime = pct * localAudio.duration;
  } else {
    synthElapsed = pct * track.duration;
    currentTimeEl.textContent = formatTime(synthElapsed);
  }
});

localAudio.addEventListener('loadedmetadata', () => {
  durationTimeEl.textContent = formatTime(localAudio.duration);
});

localAudio.addEventListener('timeupdate', () => {
  if (localAudio.duration) {
    seekBar.value = String((localAudio.currentTime / localAudio.duration) * 100);
    currentTimeEl.textContent = formatTime(localAudio.currentTime);
  }
});

localAudio.addEventListener('ended', () => {
  loadTrack((currentIndex + 1) % tracks.length, true);
});

audioUpload.addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  const firstAdded = tracks.length;
  files.forEach((file) => {
    tracks.push({
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: 'Local Audio File',
      type: 'local',
      url: URL.createObjectURL(file),
      duration: 0,
      gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 55%, #0f172a 100%)',
    });
  });
  loadTrack(firstAdded, true);
});

loadTrack(0, false);
