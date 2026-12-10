import { render3DSceneFrame } from './compositor.js';
import { probeAllEncoderCandidates } from './encoderProbe.js';
import { export720pMp4 } from './exporter.js';

const stage = document.getElementById('stage');
const stageWrap = document.getElementById('stage-wrap');
const ctx = stage.getContext('2d');

const recordBtn = document.getElementById('record-btn');
const fileInput = document.getElementById('file-input');
const demoBtn = document.getElementById('demo-btn');
const exportBtn = document.getElementById('export-btn');
const cancelExportBtn = document.getElementById('cancel-export-btn');
const playBtn = document.getElementById('play-btn');
const scrubber = document.getElementById('scrubber');
const timeLabel = document.getElementById('time-label');
const sourceLabel = document.getElementById('source-label');

const pitchInput = document.getElementById('pitch');
const yawInput = document.getElementById('yaw');
const gridInput = document.getElementById('grid');
const orbitSwayInput = document.getElementById('orbit-sway');
const wallpaperInput = document.getElementById('wallpaper');
const windowFrameInput = document.getElementById('window-frame');
const addressTextInput = document.getElementById('address-text');
const paddingInput = document.getElementById('padding');

const pitchVal = document.getElementById('pitch-val');
const yawVal = document.getElementById('yaw-val');
const gridVal = document.getElementById('grid-val');
const padVal = document.getElementById('pad-val');

const exportStatus = document.getElementById('export-status');
const exportProgress = document.getElementById('export-progress');
const probeBtn = document.getElementById('probe-btn');
const probeOut = document.getElementById('probe-out');

const cardCanvas = document.createElement('canvas');

const state = {
  mode: 'demo', // 'demo' | 'video' | 'recording'
  playing: true,
  demoTimeSec: 0,
  demoDurationSec: 8,
  videoBlob: null,
  videoEl: null,
  videoUrl: null,
  videoDurationSec: 8,
  liveStream: null,
  liveVideoEl: null,
  recorder: null,
  recStartMs: 0,
  exportAbort: null,
  lastTickMs: performance.now(),
};

function getRenderOptions() {
  return {
    wallpaper: wallpaperInput.value,
    windowFrame: windowFrameInput.value,
    addressText: addressTextInput.value.trim(),
    cornerRadius: 18,
    padding: Number(paddingInput.value) / 100,
    pitchDeg: Number(pitchInput.value),
    yawDeg: Number(yawInput.value),
    orbitSway: orbitSwayInput.checked,
    gridRows: Number(gridInput.value),
  };
}

function cleanupLoadedVideo() {
  if (state.videoEl) {
    state.videoEl.pause();
    state.videoEl.src = '';
    state.videoEl = null;
  }
  if (state.videoUrl) {
    URL.revokeObjectURL(state.videoUrl);
    state.videoUrl = null;
  }
}

async function loadVideoBlob(blob, label) {
  cleanupLoadedVideo();
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.src = url;

  await new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Failed to decode selected video'));
  });

  // WebM blobs recorded via MediaRecorder sometimes report Infinity duration initially
  let duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  if (!duration) {
    video.currentTime = 1e6;
    await new Promise((r) => {
      video.onseeked = r;
      setTimeout(r, 300);
    });
    duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8;
    video.currentTime = 0;
  }

  state.mode = 'video';
  state.videoBlob = blob;
  state.videoEl = video;
  state.videoUrl = url;
  state.videoDurationSec = Math.min(60, Math.max(1, duration));
  scrubber.max = state.videoDurationSec.toFixed(2);
  scrubber.value = '0';
  sourceLabel.textContent = `Source: ${label}`;
  state.playing = true;
  playBtn.textContent = '⏸ Pause';
  await video.play().catch(() => {});
}

function switchToDemo() {
  cleanupLoadedVideo();
  state.mode = 'demo';
  state.videoBlob = null;
  state.demoTimeSec = 0;
  scrubber.max = String(state.demoDurationSec);
  scrubber.value = '0';
  sourceLabel.textContent = 'Source: Built-in Demo';
  state.playing = true;
  playBtn.textContent = '⏸ Pause';
}

function stopRecording() {
  if (state.recorder && state.recorder.state !== 'inactive') {
    state.recorder.stop();
  }
}

recordBtn.addEventListener('click', async () => {
  if (state.mode === 'recording') {
    stopRecording();
    return;
  }

  if (!navigator.mediaDevices?.getDisplayMedia) {
    exportStatus.textContent = 'Screen capture requires HTTPS or localhost.';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: false,
    });
    cleanupLoadedVideo();

    const liveVideo = document.createElement('video');
    liveVideo.muted = true;
    liveVideo.playsInline = true;
    liveVideo.srcObject = stream;
    await liveVideo.play();

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      state.liveStream = null;
      state.liveVideoEl = null;
      state.recorder = null;
      recordBtn.textContent = '⏺ Record Screen';
      recordBtn.classList.remove('btn-danger');

      if (chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType });
        await loadVideoBlob(blob, 'Screen Recording');
      } else {
        switchToDemo();
      }
    };

    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      stopRecording();
    });

    state.mode = 'recording';
    state.liveStream = stream;
    state.liveVideoEl = liveVideo;
    state.recorder = recorder;
    state.recStartMs = performance.now();
    recorder.start(250);

    recordBtn.textContent = '⏹ Stop Recording';
    recordBtn.classList.add('btn-danger');
    sourceLabel.textContent = 'Source: Live Screen Capture';
  } catch (err) {
    exportStatus.textContent = `Capture cancelled: ${err?.message || err}`;
  }
});

fileInput.addEventListener('change', async (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;
  try {
    await loadVideoBlob(file, file.name);
  } catch (err) {
    exportStatus.textContent = String(err?.message || err);
  }
  fileInput.value = '';
});

stageWrap.addEventListener('dragover', (ev) => {
  ev.preventDefault();
  stageWrap.classList.add('dragover');
});
stageWrap.addEventListener('dragleave', () => {
  stageWrap.classList.remove('dragover');
});
stageWrap.addEventListener('drop', async (ev) => {
  ev.preventDefault();
  stageWrap.classList.remove('dragover');
  const file = ev.dataTransfer?.files?.[0];
  if (!file || !file.type.startsWith('video/')) return;
  try {
    await loadVideoBlob(file, file.name);
  } catch (err) {
    exportStatus.textContent = String(err?.message || err);
  }
});

demoBtn.addEventListener('click', switchToDemo);

playBtn.addEventListener('click', () => {
  if (state.mode === 'recording') return;
  state.playing = !state.playing;
  playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Play';
  if (state.mode === 'video' && state.videoEl) {
    if (state.playing) state.videoEl.play().catch(() => {});
    else state.videoEl.pause();
  }
});

scrubber.addEventListener('input', () => {
  const t = Number(scrubber.value);
  if (state.mode === 'video' && state.videoEl) {
    state.videoEl.currentTime = t;
  } else if (state.mode === 'demo') {
    state.demoTimeSec = t;
  }
});

exportBtn.addEventListener('click', async () => {
  if (state.mode === 'recording') {
    exportStatus.textContent = 'Stop screen recording before exporting.';
    return;
  }
  const abort = new AbortController();
  state.exportAbort = abort;
  exportBtn.disabled = true;
  cancelExportBtn.style.display = 'inline-flex';
  exportProgress.style.width = '0%';
  exportStatus.textContent = 'Initializing WebCodecs H.264 encoder...';

  const startedAt = performance.now();
  try {
    const durationSec = state.mode === 'video' ? state.videoDurationSec : state.demoDurationSec;
    const res = await export720pMp4({
      videoBlob: state.mode === 'video' ? state.videoBlob : null,
      durationSec,
      fps: 30,
      renderOptions: getRenderOptions(),
      signal: abort.signal,
      onProgress: ({ frame, totalFrames, percent, encoder }) => {
        exportProgress.style.width = `${percent}%`;
        exportStatus.textContent = `Encoding ${frame}/${totalFrames} (${percent}%) · ${encoder}`;
      },
    });

    const elapsed = ((performance.now() - startedAt) / 1000).toFixed(1);
    const sizeMb = (res.blob.size / (1024 * 1024)).toFixed(2);
    exportProgress.style.width = '100%';
    exportStatus.textContent = `Done in ${elapsed}s · ${sizeMb} MB · ${res.encoder}`;

    const dlUrl = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = 'webcodecs-3d-demo-720p.mp4';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(dlUrl), 5000);
  } catch (err) {
    if (err?.name === 'AbortError') {
      exportStatus.textContent = 'Export cancelled.';
    } else {
      exportStatus.textContent = `Export failed: ${err?.message || err}`;
    }
  } finally {
    state.exportAbort = null;
    exportBtn.disabled = false;
    cancelExportBtn.style.display = 'none';
  }
});

cancelExportBtn.addEventListener('click', () => {
  state.exportAbort?.abort();
});

probeBtn.addEventListener('click', async () => {
  probeOut.textContent = 'Probing VideoEncoder.isConfigSupported()...';
  const result = await probeAllEncoderCandidates({
    width: 1280,
    height: 720,
    bitrate: 4_000_000,
    framerate: 30,
  });
  probeOut.textContent = JSON.stringify(result, null, 2);
});

function tick(nowMs) {
  const dt = Math.min(0.1, (nowMs - state.lastTickMs) / 1000);
  state.lastTickMs = nowMs;

  pitchVal.textContent = pitchInput.value;
  yawVal.textContent = yawInput.value;
  gridVal.textContent = gridInput.value;
  padVal.textContent = paddingInput.value;

  let t = 0;
  let mediaSource = null;
  let mediaWidth = 1280;
  let mediaHeight = 720;

  if (state.mode === 'recording' && state.liveVideoEl) {
    t = (nowMs - state.recStartMs) / 1000;
    mediaSource = state.liveVideoEl;
    mediaWidth = state.liveVideoEl.videoWidth || 1280;
    mediaHeight = state.liveVideoEl.videoHeight || 720;
    timeLabel.textContent = `REC ${t.toFixed(1)}s`;
  } else if (state.mode === 'video' && state.videoEl) {
    t = state.videoEl.currentTime || 0;
    mediaSource = state.videoEl.readyState >= 2 ? state.videoEl : null;
    mediaWidth = state.videoEl.videoWidth || 1280;
    mediaHeight = state.videoEl.videoHeight || 720;
    scrubber.value = String(t);
    timeLabel.textContent = `${t.toFixed(1)}s / ${state.videoDurationSec.toFixed(1)}s`;
  } else {
    if (state.playing) {
      state.demoTimeSec = (state.demoTimeSec + dt) % state.demoDurationSec;
    }
    t = state.demoTimeSec;
    scrubber.value = String(t);
    timeLabel.textContent = `${t.toFixed(1)}s / ${state.demoDurationSec.toFixed(1)}s`;
  }

  render3DSceneFrame(ctx, cardCanvas, {
    ...getRenderOptions(),
    targetWidth: stage.width,
    targetHeight: stage.height,
    timeSec: t,
    mediaSource,
    mediaWidth,
    mediaHeight,
  });

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
