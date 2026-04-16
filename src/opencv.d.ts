/* Minimal OpenCV.js type declarations for FollowBar */
declare const cv: {
  Mat: new () => CvMat;
  MatVector: new () => CvMatVector;

  // color conversion
  cvtColor(src: CvMat, dst: CvMat, code: number): void;

  // image processing
  GaussianBlur(src: CvMat, dst: CvMat, ksize: CvSize, sigmaX: number): void;
  HoughCircles(
    image: CvMat,
    circles: CvMat,
    method: number,
    dp: number,
    minDist: number,
    param1: number,
    param2: number,
    minRadius: number,
    maxRadius: number,
  ): void;

  // constants
  COLOR_RGBA2GRAY: number;
  HOUGH_GRADIENT: number;

  // utilities
  matFromImageData(imageData: ImageData): CvMat;
  Size: new (w: number, h: number) => CvSize;
};

interface CvMat {
  rows: number;
  cols: number;
  data32F: Float32Array;
  delete(): void;
}

interface CvMatVector {
  size(): number;
  get(i: number): CvMat;
  delete(): void;
}

interface CvSize {}

interface Window {
  __opencvReady?: boolean;
  cv: typeof cv;
}
