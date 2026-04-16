/**
 * main.ts — FollowBar v2
 * Upload vídeo → processa frame a frame → exibe trajetória
 */

import './style.css';
import { detectCircles, defaultConfig, type DetectorConfig, type Circle } from './detector';

// ─────────────────────────────────────────────
// UI
// ─────────────────────────────────────────────
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div id="cv-loading">
    <div class="loader-title">FOLLOW<span style="color:#e8ff00">BAR</span></div>
    <div class="loader-sub">Carregando OpenCV…</div>
    <div class="loader-bar"><div class="loader-bar-inner"></div></div>
  </div>

  <header>
    <div class="logo">FOLLOW<span>BAR</span></div>
    <div style="font-size:10px;letter-spacing:3px;color:#e8ff00">fcmfreire & cloud.ai</div>
    <div style="font-size:10px;letter-spacing:3px;color:var(--muted)">ANÁLISE DE MOVIMENTO</div>
  </header>

  <main>

    <!-- FASE 1: UPLOAD -->
    <div class="phase active" id="phase-upload">
      <div class="drop-zone" id="drop-zone">
        <input type="file" id="file-input" accept="video/*" />
        <div class="drop-icon">🎬</div>
        <div class="drop-title">Arraste o vídeo aqui</div>
        <div class="drop-sub">ou clique para selecionar</div>
      </div>

      <div class="upload-tip">
        💡 <strong>Dica:</strong> Para melhor resultado, grave em <strong>câmera lenta</strong> (120fps ou 240fps).<br>
        No iPhone: Câmera → Câmera Lenta. No Android: varia por modelo.<br>
        Formatos suportados: <strong>MP4, MOV, WebM</strong>
      </div>
    </div>

    <!-- FASE 2: CONFIGURAR + PROCESSAR -->
    <div class="phase" id="phase-process">
      <div class="process-wrap">

        <div class="section-title">Prévia do vídeo</div>
        <div class="video-row">
          <video id="preview-video" muted playsinline controls></video>
        </div>

        <div class="section-title">Parâmetros de detecção</div>
        <div class="params-row">
          <div class="param-card">
            <label>Sensibilidade (param2)</label>
            <input type="range" id="p-param2" min="10" max="80" value="60" />
            <div class="param-val" id="v-param2">60</div>
          </div>
          <div class="param-card">
            <label>Raio mínimo (px)</label>
            <input type="range" id="p-minr" min="5" max="150" value="20" />
            <div class="param-val" id="v-minr">20</div>
          </div>
          <div class="param-card">
            <label>Raio máximo (px)</label>
            <input type="range" id="p-maxr" min="50" max="500" value="300" />
            <div class="param-val" id="v-maxr">300</div>
          </div>
        </div>

        <div style="display:flex;gap:12px;align-items:center">
          <button class="btn btn-primary" id="btn-process">▶ ANALISAR VÍDEO</button>
          <button class="btn btn-secondary" id="btn-back-upload">← TROCAR VÍDEO</button>
          <div id="process-status" style="font-size:10px;letter-spacing:2px;color:var(--muted)"></div>
        </div>

        <div class="progress-block" id="progress-block" style="display:none">
          <div class="progress-header">
            <span class="progress-label">Processando frames</span>
            <span class="progress-pct" id="progress-pct">0%</span>
          </div>
          <div class="progress-bar"><div class="progress-bar-inner" id="progress-bar"></div></div>
        </div>

        <div class="stats-row" id="live-stats" style="display:none">
          <div class="stat-card">
            <div class="label">Frame atual</div>
            <div class="value accent" id="ls-frame">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Total frames</div>
            <div class="value" id="ls-total">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Círculos detectados</div>
            <div class="value accent" id="ls-circles">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Pontos gravados</div>
            <div class="value" id="ls-points">0</div>
          </div>
        </div>

      </div>
    </div>

    <!-- FASE 3: RESULTADO -->
    <div class="phase" id="phase-result">
      <div class="result-wrap">

        <div class="section-title">Resultado — trajetória detectada</div>
        <div class="result-video-wrap">
          <video id="result-video" muted playsinline loop controls></video>
          <canvas id="result-canvas"></canvas>
        </div>

        <div class="result-stats stats-row">
          <div class="stat-card">
            <div class="label">Frames analisados</div>
            <div class="value accent" id="rs-frames">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Pontos na trilha</div>
            <div class="value" id="rs-points">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Distância total</div>
            <div class="value accent" id="rs-dist">0 px</div>
          </div>
          <div class="stat-card">
            <div class="label">Amplitude vertical</div>
            <div class="value" id="rs-amp">0 px</div>
          </div>
        </div>

        <div class="actions">
          <button class="btn btn-primary" id="btn-save-video">⬇ SALVAR VÍDEO COM TRILHA</button>
          <button class="btn btn-secondary" id="btn-reprocess">⚙ REPROCESSAR</button>
          <button class="btn btn-danger" id="btn-new">✕ NOVO VÍDEO</button>
        </div>

        <div id="save-status" style="font-size:10px;letter-spacing:2px;color:var(--muted);min-height:16px"></div>

      </div>
    </div>

  </main>
`;

// ─────────────────────────────────────────────
// Element refs
// ─────────────────────────────────────────────
const cvLoading     = document.getElementById('cv-loading')!;
const phaseUpload   = document.getElementById('phase-upload')!;
const phaseProcess  = document.getElementById('phase-process')!;
const phaseResult   = document.getElementById('phase-result')!;

const dropZone      = document.getElementById('drop-zone')!;
const fileInput     = document.getElementById('file-input') as HTMLInputElement;
const previewVideo  = document.getElementById('preview-video') as HTMLVideoElement;
const resultVideo   = document.getElementById('result-video') as HTMLVideoElement;
const resultCanvas  = document.getElementById('result-canvas') as HTMLCanvasElement;

const btnProcess    = document.getElementById('btn-process') as HTMLButtonElement;
const btnBackUpload = document.getElementById('btn-back-upload') as HTMLButtonElement;
const btnSaveVideo  = document.getElementById('btn-save-video') as HTMLButtonElement;
const btnReprocess  = document.getElementById('btn-reprocess') as HTMLButtonElement;
const btnNew        = document.getElementById('btn-new') as HTMLButtonElement;

const progressBlock = document.getElementById('progress-block')!;
const progressBar   = document.getElementById('progress-bar')!;
const progressPct   = document.getElementById('progress-pct')!;
const liveStats     = document.getElementById('live-stats')!;
const processStatus = document.getElementById('process-status')!;
const saveStatus    = document.getElementById('save-status')!;

// param sliders
const sliders = [
  { input: 'p-param2', val: 'v-param2', key: 'param2' },
  { input: 'p-minr',   val: 'v-minr',   key: 'minRadius' },
  { input: 'p-maxr',   val: 'v-maxr',   key: 'maxRadius' },
] as const;

// ─────────────────────────────────────────────
// State
// ─────────────────────────────────────────────
let videoFile: File | null = null;
let videoURL:  string      = '';
let trail:     Array<{ x: number; y: number; frame: number }> = [];
let totalFrames = 0;
let cvReady = false;
const config: DetectorConfig = { ...defaultConfig };

// ─────────────────────────────────────────────
// OpenCV ready
// ─────────────────────────────────────────────
function onCVReady() {
  cvReady = true;
  cvLoading.classList.add('hidden');
}
if ((window as any).__opencvReady) onCVReady();
else window.addEventListener('opencv-ready', onCVReady, { once: true });

// ─────────────────────────────────────────────
// Phase helpers
// ─────────────────────────────────────────────
function showPhase(phase: HTMLElement) {
  [phaseUpload, phaseProcess, phaseResult].forEach(p => p.classList.remove('active'));
  phase.classList.add('active');
}

// ─────────────────────────────────────────────
// Slider wiring
// ─────────────────────────────────────────────
sliders.forEach(({ input, val, key }) => {
  const el = document.getElementById(input) as HTMLInputElement;
  const vl = document.getElementById(val)!;
  el.addEventListener('input', () => {
    vl.textContent = el.value;
    (config as any)[key] = Number(el.value);
  });
});

// ─────────────────────────────────────────────
// Upload / drag-drop
// ─────────────────────────────────────────────
function loadFile(file: File) {
  if (!file.type.startsWith('video/')) return;
  videoFile = file;
  if (videoURL) URL.revokeObjectURL(videoURL);
  videoURL = URL.createObjectURL(file);
  previewVideo.src = videoURL;
  showPhase(phaseProcess);
  progressBlock.style.display = 'none';
  liveStats.style.display = 'none';
  btnProcess.disabled = false;
  processStatus.textContent = '';
}

fileInput.addEventListener('change', () => {
  if (fileInput.files?.[0]) loadFile(fileInput.files[0]);
});

dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer?.files[0];
  if (file) loadFile(file);
});

btnBackUpload.addEventListener('click', () => showPhase(phaseUpload));
btnNew.addEventListener('click', () => {
  trail = [];
  showPhase(phaseUpload);
});
btnReprocess.addEventListener('click', () => showPhase(phaseProcess));

// ─────────────────────────────────────────────
// Core: extract frames & detect circles
// ─────────────────────────────────────────────
async function processVideo(): Promise<void> {
  if (!videoFile || !cvReady) return;

  btnProcess.disabled = true;
  progressBlock.style.display = 'flex';
  liveStats.style.display = 'grid';
  trail = [];

  // Create offscreen video + canvas for frame extraction
  const vid = document.createElement('video');
  vid.src = videoURL;
  vid.muted = true;

  await new Promise<void>(res => { vid.onloadedmetadata = () => res(); });

  const duration = vid.duration;
  const fps      = 30; // sample rate — increase for slow-mo videos
  const step     = 1 / fps;
  totalFrames    = Math.ceil(duration / step);

  document.getElementById('ls-total')!.textContent = String(totalFrames);

  const offscreen = document.createElement('canvas');
  const ctx       = offscreen.getContext('2d', { willReadFrequently: true })!;
  offscreen.width  = vid.videoWidth  || 1280;
  offscreen.height = vid.videoHeight || 720;

  let frame = 0;
  let detectedCount = 0;

  for (let t = 0; t < duration; t += step) {
    // Seek video to timestamp
    vid.currentTime = t;
    await new Promise<void>(res => { vid.onseeked = () => res(); });

    // Draw frame
    ctx.drawImage(vid, 0, 0, offscreen.width, offscreen.height);
    const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);

    // Detect
    const circles: Circle[] = detectCircles(imageData, config);
    if (circles.length > 0) {
      const best = circles[0]; // largest circle
      trail.push({ x: best.x, y: best.y, frame });
      detectedCount++;
    }

    frame++;

    // Update UI every 5 frames
    if (frame % 5 === 0 || frame === totalFrames) {
      const pct = Math.round((frame / totalFrames) * 100);
      progressBar.style.width = `${pct}%`;
      progressPct.textContent = `${pct}%`;
      document.getElementById('ls-frame')!.textContent   = String(frame);
      document.getElementById('ls-circles')!.textContent = String(detectedCount);
      document.getElementById('ls-points')!.textContent  = String(trail.length);
      // Yield to browser
      await new Promise(res => setTimeout(res, 0));
    }
  }

  processStatus.textContent = `✓ ${trail.length} pontos detectados`;
  showResult(vid.videoWidth, vid.videoHeight);
}

btnProcess.addEventListener('click', processVideo);

// ─────────────────────────────────────────────
// Show result
// ─────────────────────────────────────────────
function showResult(vw: number, vh: number) {
  resultVideo.src = videoURL;
  showPhase(phaseResult);

  // Stats
  document.getElementById('rs-frames')!.textContent = String(totalFrames);
  document.getElementById('rs-points')!.textContent = String(trail.length);

  if (trail.length > 1) {
    let dist = 0;
    for (let i = 1; i < trail.length; i++) {
      const dx = trail[i].x - trail[i-1].x;
      const dy = trail[i].y - trail[i-1].y;
      dist += Math.sqrt(dx*dx + dy*dy);
    }
    document.getElementById('rs-dist')!.textContent = `${Math.round(dist)} px`;

    const ys = trail.map(p => p.y);
    const amp = Math.max(...ys) - Math.min(...ys);
    document.getElementById('rs-amp')!.textContent = `${Math.round(amp)} px`;
  }

  // Draw trail overlay on result video
  resultVideo.onloadedmetadata = () => {
    resultCanvas.width  = resultVideo.videoWidth  || vw;
    resultCanvas.height = resultVideo.videoHeight || vh;
    drawTrailOnCanvas(resultCanvas, vw, vh);
  };

  // Redraw on play
  resultVideo.addEventListener('play', () => animateTrail(resultCanvas, vw, vh));
}

function drawTrailOnCanvas(canvas: HTMLCanvasElement, vw: number, vh: number) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / vw;
  const sy = h / vh;

  ctx.clearRect(0, 0, w, h);
  if (trail.length < 2) return;

  // Draw full trail
  ctx.beginPath();
  trail.forEach((p, i) => {
    const x = p.x * sx;
    const y = p.y * sy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = 'rgba(232,255,0,0.85)';
  ctx.lineWidth   = 7.5;
  ctx.lineJoin    = 'round';
  ctx.lineCap     = 'round';
  ctx.stroke();

  // Start dot
  const s = trail[0];
  ctx.beginPath();
  ctx.arc(s.x * sx, s.y * sy, 6, 0, Math.PI*2);
  ctx.fillStyle = '#00ff88';
  ctx.fill();

  // End dot
  const e = trail[trail.length - 1];
  ctx.beginPath();
  ctx.arc(e.x * sx, e.y * sy, 6, 0, Math.PI*2);
  ctx.fillStyle = '#ff4444';
  ctx.fill();
}

let trailAnimId = 0;
function animateTrail(canvas: HTMLCanvasElement, vw: number, vh: number) {
  cancelAnimationFrame(trailAnimId);
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / vw;
  const sy = h / vh;

  const fps    = 30;
  const step   = 1 / fps;

  function draw() {
    trailAnimId = requestAnimationFrame(draw);
    ctx.clearRect(0, 0, w, h);
    if (trail.length < 2) return;

    const currentTime = resultVideo.currentTime;
    const currentFrame = Math.floor(currentTime / step);

    // Points up to current frame
    const visible = trail.filter(p => p.frame <= currentFrame);
    if (visible.length < 2) return;

    // Trail line
    ctx.beginPath();
    visible.forEach((p, i) => {
      const x = p.x * sx;
      const y = p.y * sy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(232,255,0,0.85)';
    ctx.lineWidth   = 7.5;
    ctx.lineJoin    = 'round';
    ctx.lineCap     = 'round';
    ctx.stroke();

    // Current position dot
    const last = visible[visible.length - 1];
    ctx.beginPath();
    ctx.arc(last.x * sx, last.y * sy, 7, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(232,255,0,0.9)';
    ctx.fill();
  }

  draw();
}

// ─────────────────────────────────────────────
// Save video with trail
// ─────────────────────────────────────────────
btnSaveVideo.addEventListener('click', async () => {
  if (!videoFile || trail.length === 0) return;

  btnSaveVideo.disabled = true;
  saveStatus.textContent = 'Preparando vídeo…';

  try {
    const vid = document.createElement('video');
    vid.src  = videoURL;
    vid.muted = true;
    await new Promise<void>(res => { vid.onloadedmetadata = () => res(); });

    const vw = vid.videoWidth;
    const vh = vid.videoHeight;
    const duration = vid.duration;
    const fps  = 30;
    const step = 1 / fps;

    const offscreen = document.createElement('canvas');
    offscreen.width  = vw;
    offscreen.height = vh;
    const ctx = offscreen.getContext('2d')!;

    const stream   = offscreen.captureStream(fps);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    const chunks: Blob[] = [];
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };

    recorder.start();

    const sx = vw / vw; // 1
    const sy = vh / vh; // 1

    for (let t = 0; t < duration; t += step) {
      vid.currentTime = t;
      await new Promise<void>(res => { vid.onseeked = () => res(); });

      ctx.drawImage(vid, 0, 0, vw, vh);

      const currentFrame = Math.floor(t / step);
      const visible = trail.filter(p => p.frame <= currentFrame);

      if (visible.length >= 2) {
        ctx.beginPath();
        visible.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = 'rgba(232,255,0,0.9)';
        ctx.lineWidth   = 6;
        ctx.lineJoin    = 'round';
        ctx.lineCap     = 'round';
        ctx.stroke();

        const last = visible[visible.length - 1];
        ctx.beginPath();
        ctx.arc(last.x, last.y, 8, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(232,255,0,0.9)';
        ctx.fill();
      }

      const pct = Math.round((t / duration) * 100);
      saveStatus.textContent = `Renderizando… ${pct}%`;
      await new Promise(res => setTimeout(res, 0));
    }

    recorder.stop();
    await new Promise<void>(res => { recorder.onstop = () => res(); });

    const blob = new Blob(chunks, { type: 'video/webm' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `followbar-${Date.now()}.webm`;
    a.click();
    URL.revokeObjectURL(url);

    saveStatus.textContent = '✓ Vídeo salvo!';
  } catch (err) {
    console.error(err);
    saveStatus.textContent = '✗ Erro ao salvar. Tente outro navegador.';
  } finally {
    btnSaveVideo.disabled = false;
  }
});
