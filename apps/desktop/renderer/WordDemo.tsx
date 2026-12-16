import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import './word-demo.css';

const Slider = ({
  label,
  value,
  shown,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  shown: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) => (
  <label className="wd-slider">
    <span>{label}</span>
    <b>{shown}</b>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-valuetext={shown}
      onChange={(event) => onChange(Number(event.currentTarget.value))}
    />
  </label>
);

const Demo = ({ children, note }: { children: ReactNode; note: string }) => (
  <section className="wd" aria-label="Try it">
    {children}
    <p className="mu">{note}</p>
  </section>
);

const WIDTH = 320;
const HEIGHT = 180;

/** A small landscape, drawn at the size of the canvas it is given. */
const paintScene = (canvas: HTMLCanvasElement): CanvasRenderingContext2D | null => {
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  if (!paint) return null;
  const fill = (color: string, points: readonly (readonly [number, number])[]): void => {
    paint.fillStyle = color;
    paint.beginPath();
    for (const [x, y] of points) paint.lineTo(x, y);
    paint.fill();
  };
  paint.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  const sky = paint.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#3b6ea5');
  sky.addColorStop(1, '#f6c48a');
  paint.fillStyle = sky;
  paint.fillRect(0, 0, WIDTH, HEIGHT);
  paint.fillStyle = '#fff1c9';
  paint.beginPath();
  paint.arc(236, 58, 20, 0, Math.PI * 2);
  paint.fill();
  fill('#51718f', [
    [0, 132],
    [64, 60],
    [128, 124],
    [186, 76],
    [262, 130],
    [320, 96],
    [320, 180],
    [0, 180],
  ]);
  fill('#ffffff', [
    [64, 60],
    [82, 78],
    [66, 74],
    [50, 76],
  ]);
  fill('#2d4a3e', [
    [0, 150],
    [120, 128],
    [220, 152],
    [320, 134],
    [320, 180],
    [0, 180],
  ]);
  for (const x of [28, 46, 278, 296]) {
    fill('#16291f', [
      [x, 112],
      [x + 9, 150],
      [x - 9, 150],
    ]);
  }
  fill('#c4553d', [
    [148, 132],
    [168, 116],
    [188, 132],
  ]);
  paint.fillStyle = '#f3e6d0';
  paint.fillRect(152, 132, 32, 20);
  paint.fillStyle = '#4a3325';
  paint.fillRect(164, 139, 8, 13);
  return paint;
};

const ResolutionDemo = () => {
  const [width, setWidth] = useState(32);
  const height = Math.round((width * HEIGHT) / WIDTH);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) paintScene(canvas.current);
  }, [width]);
  return (
    <Demo note="More pixels show more detail. The picture itself stays the same size.">
      <canvas ref={canvas} className="wd-picture wd-blocky" width={width} height={height} />
      <Slider
        label="Resolution"
        value={width}
        shown={`${width} × ${height} pixels`}
        min={16}
        max={640}
        step={16}
        onChange={setWidth}
      />
    </Demo>
  );
};

/** Rough copy of what a strongly compressed photo looks like: blocks of 8 pixels that lose detail. */
const compress = (paint: CanvasRenderingContext2D, quality: number): void => {
  const loss = 1 - quality / 100;
  const steps = 4 + loss * 60;
  const image = paint.getImageData(0, 0, WIDTH, HEIGHT);
  const { data } = image;
  for (let top = 0; top < HEIGHT; top += 8) {
    for (let left = 0; left < WIDTH; left += 8) {
      const spots: number[] = [];
      for (let y = top; y < Math.min(top + 8, HEIGHT); y += 1)
        for (let x = left; x < Math.min(left + 8, WIDTH); x += 1) spots.push((y * WIDTH + x) * 4);
      for (let channel = 0; channel < 3; channel += 1) {
        const average =
          spots.reduce((sum, spot) => sum + (data[spot + channel] ?? 0), 0) / spots.length;
        const flat = Math.round(average / steps) * steps;
        for (const spot of spots)
          data[spot + channel] = (data[spot + channel] ?? 0) * (1 - loss) + flat * loss;
      }
    }
  }
  paint.putImageData(image, 0, 0);
};

const CompressionDemo = () => {
  const [quality, setQuality] = useState(20);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = canvas.current && paintScene(canvas.current);
    if (paint && quality < 100) compress(paint, quality);
  }, [quality]);
  return (
    <Demo note="Lower quality gives a smaller file, but blocks appear. Around 80% is often a good choice for photos.">
      <canvas ref={canvas} className="wd-picture" width={WIDTH} height={HEIGHT} />
      <Slider
        label="Quality"
        value={quality}
        shown={`${quality}%`}
        min={0}
        max={100}
        step={5}
        onChange={setQuality}
      />
    </Demo>
  );
};

const FrameRateDemo = () => {
  const [rate, setRate] = useState(10);
  const [playing, setPlaying] = useState(false);
  const ball = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      // One trip across and back takes three seconds at every frame rate.
      const turn = (performance.now() % 3000) / 1500;
      const place = turn > 1 ? 2 - turn : turn;
      if (ball.current) ball.current.style.left = `calc(${place * 100}% - ${place * 34}px)`;
    }, 1000 / rate);
    return () => window.clearInterval(timer);
  }, [playing, rate]);
  return (
    <Demo note="The ball always travels equally fast. Only the number of pictures per second changes.">
      <div className="wd-track">
        <span ref={ball} />
      </div>
      <Slider
        label="Frame rate"
        value={rate}
        shown={`${rate} pictures per second`}
        min={5}
        max={60}
        step={5}
        onChange={setRate}
      />
      <button className="bt sm" type="button" onClick={() => setPlaying(!playing)}>
        {playing ? 'Stop' : 'Play'}
      </button>
    </Demo>
  );
};

const LatencyDemo = () => {
  const [delay, setDelay] = useState(1500);
  const [state, setState] = useState<'ready' | 'waiting' | 'done'>('ready');
  useEffect(() => {
    if (state !== 'waiting') return;
    const timer = window.setTimeout(() => setState('done'), delay);
    return () => window.clearTimeout(timer);
  }, [state, delay]);
  return (
    <Demo note="Try 100, 1000 and 3000. From about one second, people start to wonder whether it works.">
      <div className="wd-answer" role="status">
        {state === 'ready' ? 'Press Send' : state === 'waiting' ? 'Waiting…' : '✓ Answer received'}
      </div>
      <Slider
        label="Latency"
        value={delay}
        shown={`${delay} ms`}
        min={100}
        max={3000}
        step={100}
        onChange={(value) => {
          setDelay(value);
          setState('ready');
        }}
      />
      <button
        className="bt sm"
        type="button"
        disabled={state === 'waiting'}
        onClick={() => setState('waiting')}
      >
        Send
      </button>
    </Demo>
  );
};

const SHAPES = [
  ['1:1', 'profile pictures'],
  ['4:3', 'photos and older screens'],
  ['16:9', 'video and most screens'],
  ['9:16', 'phone videos'],
] as const;

const AspectRatioDemo = () => {
  const [shape, setShape] = useState<(typeof SHAPES)[number]>(SHAPES[2]);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) paintScene(canvas.current);
  }, []);
  return (
    <Demo note={`${shape[0]} is common for ${shape[1]}. The picture is cropped, not stretched.`}>
      <div className="wd-shape">
        <canvas
          ref={canvas}
          width={WIDTH * 2}
          height={HEIGHT * 2}
          style={{ aspectRatio: shape[0].replace(':', ' / ') }}
        />
      </div>
      <div className="wd-choices" role="group" aria-label="Aspect ratio">
        {SHAPES.map((item) => (
          <button
            key={item[0]}
            className="bt sm"
            type="button"
            aria-pressed={item === shape}
            onClick={() => setShape(item)}
          >
            {item[0]}
          </button>
        ))}
      </div>
    </Demo>
  );
};

const LEAF = 'M4 20C4 9 11 4 20 4c0 10-5 16-16 16zM4 20L13 11';

const VectorDemo = () => {
  const [zoom, setZoom] = useState(5);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = canvas.current?.getContext('2d');
    if (!paint) return;
    const leaf = new Path2D(LEAF);
    paint.clearRect(0, 0, 24, 24);
    paint.fillStyle = '#3f9d6b';
    paint.fill(leaf);
    paint.strokeStyle = '#d9f2e4';
    paint.stroke(leaf);
  }, []);
  const size = { width: zoom * 24, height: zoom * 24 };
  return (
    <Demo note="Both start at the same small size. Enlarge them and compare the edges.">
      <div className="wd-pair">
        <figure>
          <div>
            <svg viewBox="0 0 24 24" style={size} aria-hidden="true">
              <path d={LEAF} fill="#3f9d6b" stroke="#d9f2e4" />
            </svg>
          </div>
          <figcaption>Vector</figcaption>
        </figure>
        <figure>
          <div>
            <canvas ref={canvas} className="wd-blocky" width={24} height={24} style={size} />
          </div>
          <figcaption>Bitmap</figcaption>
        </figure>
      </div>
      <Slider
        label="Size"
        value={zoom}
        shown={`${zoom * 100}%`}
        min={1}
        max={6}
        onChange={setZoom}
      />
    </Demo>
  );
};

const OpacityDemo = () => {
  const [opacity, setOpacity] = useState(60);
  return (
    <Demo note="The text behind the square shows through as the opacity goes down.">
      <div className="wd-glass">
        <b>Behind the square</b>
        <span style={{ opacity: opacity / 100 }} />
      </div>
      <Slider
        label="Opacity"
        value={opacity}
        shown={`${opacity}%`}
        min={0}
        max={100}
        step={5}
        onChange={setOpacity}
      />
    </Demo>
  );
};

const DEMOS: Readonly<Record<string, () => ReactElement>> = {
  'word-resolution': ResolutionDemo,
  'word-compression': CompressionDemo,
  'word-frame-rate': FrameRateDemo,
  'word-latency': LatencyDemo,
  'word-aspect-ratio': AspectRatioDemo,
  'word-vector-bitmap': VectorDemo,
  'word-opacity': OpacityDemo,
};

export const hasWordDemo = (id: string): boolean => id in DEMOS;

/** A small thing to try, for the words that are easier to see than to explain. */
export const WordDemo = ({ id }: { id: string }) => {
  const Try = DEMOS[id];
  return Try ? <Try key={id} /> : null;
};
