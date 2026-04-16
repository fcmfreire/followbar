/**
 * detector.ts — HoughCircles detection on a single ImageData frame
 */

export interface Circle { x: number; y: number; r: number; }

export interface DetectorConfig {
  dp: number;
  minDist: number;
  param1: number;
  param2: number;
  minRadius: number;
  maxRadius: number;
}

export const defaultConfig: DetectorConfig = {
  dp: 1,
  minDist: 50,
  param1: 100,
  param2: 60,
  minRadius: 20,
  maxRadius: 300,
};

export function detectCircles(imageData: ImageData, config: DetectorConfig): Circle[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CV = (window as any).cv;
  if (!CV) return [];

  let src: any = null, gray: any = null, blurred: any = null, circles: any = null;
  try {
    src     = CV.matFromImageData(imageData);
    gray    = new CV.Mat();
    blurred = new CV.Mat();
    circles = new CV.Mat();

    CV.cvtColor(src, gray, CV.COLOR_RGBA2GRAY);
    CV.GaussianBlur(gray, blurred, new CV.Size(9, 9), 2);
    CV.HoughCircles(
      blurred, circles, CV.HOUGH_GRADIENT,
      config.dp, config.minDist,
      config.param1, config.param2,
      config.minRadius, config.maxRadius,
    );

    const result: Circle[] = [];
    for (let i = 0; i < circles.cols; i++) {
      const x = circles.data32F[i * 3];
      const y = circles.data32F[i * 3 + 1];
      const r = circles.data32F[i * 3 + 2];
      if (isFinite(x) && isFinite(y) && isFinite(r)) result.push({ x, y, r });
    }
    result.sort((a, b) => b.r - a.r);
    return result;
  } catch { return []; }
  finally {
    src?.delete(); gray?.delete(); blurred?.delete(); circles?.delete();
  }
}
