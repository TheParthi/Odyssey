import { memo, useEffect, useRef } from 'react';
import { drawProp, PROP_HEIGHT, PROP_SIZE, type PropKind } from '../../../sim/props.js';
import { Stage3D } from '../../../sim/Stage3D.js';

export type Tint = 'bad' | 'warn' | null;

/** One real thing on its own small stage: the same drawing the simulations use. */
class OneThing extends Stage3D {
  constructor(
    canvas: HTMLCanvasElement,
    private readonly prop: PropKind,
    private tint: Tint,
  ) {
    super(canvas, -0.42, 0.24);
    this.resize();
  }
  setTint(t: Tint): void {
    this.tint = t;
    this.draw();
  }
  refreshTheme(): void {
    this.palette = this.readPalette();
    this.draw();
  }
  protected apply(): void {
    /* Nothing moves. */
  }
  protected draw(): void {
    if (this.w < 4 || this.h < 4) return;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const { w, d } = PROP_SIZE[this.prop];
    const wide = 1.15;
    this.fit([[-wide, -0.02, d / 2], [wide, -0.02, d / 2], [-wide, PROP_HEIGHT + 0.1, -d / 2], [wide, PROP_HEIGHT + 0.1, -d / 2]], [0, PROP_HEIGHT / 2, 0], 9);
    const tint = this.tint === 'bad' ? this.palette.bad : this.tint === 'warn' ? this.palette.compare : null;
    drawProp(
      { ctx: c, palette: this.palette, eye: this.eye, project: (v) => this.project(v), poly: (v, fill, stroke) => this.poly(v, fill, stroke), box: (...a) => this.box(...a) },
      this.prop,
      { x: 0, y: 0, z: 0, w, h: PROP_HEIGHT, d, alpha: 1, tint },
    );
  }
}

/** Decoration: the name beside it says what it is. */
export const PartPicture = memo(function PartPicture({ prop, tint = null }: { prop: PropKind; tint?: Tint }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stage = useRef<OneThing | null>(null);
  const first = useRef(tint);
  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    let s: OneThing;
    try {
      s = new OneThing(el, prop, first.current);
    } catch {
      return; // No canvas in this browser: the names still say everything.
    }
    stage.current = s;
    const redraw = () => s.refreshTheme();
    const watch = new MutationObserver(redraw);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
    scheme?.addEventListener?.('change', redraw);
    return () => {
      watch.disconnect();
      scheme?.removeEventListener?.('change', redraw);
      stage.current = null;
      s.destroy();
    };
  }, [prop]);
  useEffect(() => {
    first.current = tint;
    stage.current?.setTint(tint);
  }, [tint]);
  return <canvas ref={ref} className="sds-pic" aria-hidden="true" />;
});
