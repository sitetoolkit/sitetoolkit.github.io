// =====================================================
// input.js  -  READS THE SWIPE (finger or mouse)
// A swipe becomes: start point, end point, time and how curved it was.
// =====================================================

export class SwipeInput {
  constructor(area, trail) {
    this.area = area;                 // the part of the screen that listens
    this.trail = trail;               // canvas where the yellow swipe line is drawn
    this.onSwipe = null;              // match.js puts its own function here
    this.quick = false;               // true = do not wait for the finger to lift (diving)
    this.points = null;
    this.fade = 0;

    area.addEventListener('pointerdown', (e) => {
      if (this.points || !this.onSwipe) return;
      this.id = e.pointerId;
      this.points = [this.read(e)];
      try { area.setPointerCapture(e.pointerId); } catch (err) { /* not important */ }
    });
    area.addEventListener('pointermove', (e) => {
      if (!this.points || e.pointerId !== this.id) return;
      // some phones join several finger positions in one event
      const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const p of (all.length ? all : [e])) this.points.push(this.read(p));
      if (this.quick) {
        const s = this.measure();
        if (s.length > area.clientHeight * 0.05 && s.time > 90) this.finish();
      }
    });
    area.addEventListener('pointerup', (e) => { if (this.points && e.pointerId === this.id) { this.points.push(this.read(e)); this.finish(); } });
    area.addEventListener('pointercancel', (e) => { if (e.pointerId === this.id) this.points = null; });
    // stop the page from moving or zooming while playing
    area.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    area.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  read(e) {
    const r = this.area.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
  }

  measure() {
    const p = this.points; const a = p[0]; const b = p[p.length - 1];
    const dx = b.x - a.x; const dy = b.y - a.y; const length = Math.hypot(dx, dy);
    // Curve: how far the middle of the swipe is away from the straight line
    let bend = 0;
    if (length > 1) for (const q of p) {
      const side = ((q.x - a.x) * -dy + (q.y - a.y) * dx) / length;   // + = bulges to the right
      if (Math.abs(side) > Math.abs(bend)) bend = side;
    }
    return { start: a, end: b, dx, dy, length, time: Math.max(b.t - a.t, 1), curve: length > 1 ? bend / length : 0 };
  }

  finish() {
    const s = this.measure();
    this.old = this.points; this.points = null; this.fade = 1;
    if (s.length > 14 && this.onSwipe) this.onSwipe(s);
  }

  // Draw the swipe line
  draw(dt) {
    const pts = this.points || (this.fade > 0 ? this.old : null);
    const c = this.trail.getContext('2d');
    const w = this.area.clientWidth; const h = this.area.clientHeight;
    if (this.trail.width !== w || this.trail.height !== h) { this.trail.width = w; this.trail.height = h; }
    if (!pts && !this.dirty) return;
    c.clearRect(0, 0, w, h);
    this.dirty = !!pts;
    if (!pts || pts.length < 2) return;
    if (!this.points) this.fade = Math.max(0, this.fade - dt * 3);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      c.strokeStyle = `rgba(255,210,31,${(this.points ? 1 : this.fade) * (i / pts.length)})`;
      c.lineWidth = 2 + 9 * (i / pts.length);
      c.beginPath(); c.moveTo(pts[i - 1].x, pts[i - 1].y); c.lineTo(pts[i].x, pts[i].y); c.stroke();
    }
  }
}
