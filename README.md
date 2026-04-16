# FollowBar

Rastreador de trajetória de barra de musculação via câmera + OpenCV.js.

## Stack

| Camada      | Tecnologia |
|-------------|-----------|
| Build       | Vite 5 + TypeScript |
| Visão comp. | OpenCV.js 4.10 (HoughCircles) |
| Rendering   | Canvas 2D API |
| UI          | Vanilla TS + CSS custom properties |

## Como rodar

```bash
npm install
npm run dev
```

Abra `http://localhost:3000` — **é necessário HTTPS ou localhost** para a câmera funcionar.

## Estrutura

```
src/
  main.ts       — bootstrap, loop principal, controles
  camera.ts     — getUserMedia
  detector.ts   — HoughCircles via OpenCV.js
  trail.ts      — gravação e desenho do rastro
  style.css     — tema industrial / utilitário
  opencv.d.ts   — typings mínimos do OpenCV
```

## Controles

| Controle          | Ação |
|-------------------|------|
| **START**         | Inicia gravação da trajetória |
| **STOP**          | Para a gravação |
| **LIMPAR**        | Apaga o rastro desenhado |
| **Sensibilidade** | Ajusta `param2` do HoughCircles (menor = detecta mais círculos) |

## Dicas de uso

- Posicione a câmera lateral à barra para melhor leitura circular do anilha.
- Ajuste o slider de **Sensibilidade** até que apenas 1 círculo (o maior) seja detectado.
- O rastro é desenhado sobreposto ao vídeo em tempo real.
- O círculo amarelo maior = alvo primário rastreado.
