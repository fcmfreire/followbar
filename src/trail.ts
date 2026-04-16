/**
 * trail.ts
 * Manages recording and drawing the movement trail of the tracked circle.
 */

export interface Point {
  x: number;
  y: number;
  t: number; // timestamp ms
}

export class TrailRecorder {
  private points: Point[] = [];
  private _tracking = false;

  get tracking(): boolean { return this._tracking; }
  get length(): number    { return this.points.length; }

  start(): void {
    this.points = [];
    this._tracking = true;
  }

  stop(): void {
    this._tracking = false;
  }

  clear(): void {
    this.points = [];
    this._tracking = false;
  }

  /** Add a point (call every frame while tracking) */
  addPoint(x: number, y: number): void {
    if (!this._tracking) return;
    this.points.push({ x, y, t: performance.now() });
  }

  /**
   * Draw the trail onto a canvas context.
   * The canvas coordinate space is assumed to match the video display size.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    scaleX: number,
    scaleY: number,
  ): void {
    ctx.clearRect(0, 0, width, height);
    if (this.points.length < 2) return;

    ctx.save();
    ctx.lineCap  = 'round';
    ctx.lineJoin = 'round';

    // Draw gradient trail: older = transparent, newer = solid accent yellow
    for (let i = 1; i < this.points.length; i++) {
      const alpha = i / this.points.length;           // 0 → 1 (old → new)
      const lineW = 2 + alpha * 4;                    // thin old, thick new
      const prev  = this.points[i - 1];
      const curr  = this.points[i];

      ctx.beginPath();
      ctx.strokeStyle = `rgba(232, 255, 0, ${alpha * 0.9})`;
      ctx.lineWidth   = lineW;
      ctx.moveTo(prev.x * scaleX, prev.y * scaleY);
      ctx.lineTo(curr.x * scaleX, curr.y * scaleY);
      ctx.stroke();
    }

    // Draw glowing head at latest point
    const last = this.points[this.points.length - 1];
    const lx = last.x * scaleX;
    const ly = last.y * scaleY;

    const grd = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12);
    grd.addColorStop(0,   'rgba(232,255,0,0.9)');
    grd.addColorStop(0.4, 'rgba(232,255,0,0.3)');
    grd.addColorStop(1,   'rgba(232,255,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(lx, ly, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Calculate total distance travelled in pixels (detection space) */
  totalDistance(): number {
    let d = 0;
    for (let i = 1; i < this.points.length; i++) {
      const dx = this.points[i].x - this.points[i-1].x;
      const dy = this.points[i].y - this.points[i-1].y;
      d += Math.sqrt(dx*dx + dy*dy);
    }
    return d;
  }
}
