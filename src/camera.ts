/**
 * camera.ts
 * Handles getUserMedia camera access and stream management.
 */

export async function startCamera(videoEl: HTMLVideoElement): Promise<void> {
  // Lista todas as câmeras disponíveis
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter(d => d.kind === 'videoinput');
  console.log('📷 Câmeras encontradas:', cameras.map(c => c.label));

  // Prefere a última câmera da lista (geralmente a externa/USB)
  const preferred = cameras[0];
  console.log('✅ Usando:', preferred?.label);

  const stream = await navigator.mediaDevices.getUserMedia({
    video: preferred
      ? { deviceId: { exact: preferred.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });

  videoEl.srcObject = stream;
  videoEl.play().catch(console.error);
}

export function stopCamera(videoEl: HTMLVideoElement): void {
  const stream = videoEl.srcObject as MediaStream | null;
  stream?.getTracks().forEach(t => t.stop());
  videoEl.srcObject = null;
}