"use client";

/**
 * WebGL shader backgrounds from Paper Shaders (Apache-2.0, https://github.com/paper-design/shaders).
 * Each frame runs only while on screen and the tab is visible; reduced motion freezes it,
 * and a browser without WebGL gets a CSS gradient instead.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import {
  ColorPanels,
  FlutedGlass,
  GemSmoke,
  HalftoneCmyk,
  HalftoneDots,
  Heatmap,
  ImageDithering,
  LensDistortion,
  PaperTexture,
  Water,
  Dithering,
  DotOrbit,
  GodRays,
  GrainGradient,
  LiquidMetal,
  MeshGradient,
  Metaballs,
  NeuroNoise,
  PerlinNoise,
  PulsingBorder,
  SimplexNoise,
  SmokeRing,
  Spiral,
  Swirl,
  Voronoi,
  Warp,
  Waves,
} from "@paper-design/shaders-react";
import { Caption, SIGNAL, type SpecimenProps } from "./primitives";

const KLEIN = "#002FA7";
const INK = "#09090B";
const FILL = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;

function hasWebGL(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** Speed multiplier: 0 when off-screen, tab hidden or reduced motion. */
function useLiveSpeed(ref: React.RefObject<HTMLDivElement | null>) {
  const reduce = useReducedMotion();
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref]);
  return reduce || !onScreen || !tabVisible ? 0 : 1;
}

export function SourceTag({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="absolute right-3 top-3 z-20 rounded-full bg-black/40 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-white/60 backdrop-blur transition-colors hover:text-white"
    >
      {label}
    </a>
  );
}

const PAPER = { label: "Paper Shaders · Apache-2.0", url: "https://github.com/paper-design/shaders" };

function ShaderFrame({ fallback, caption, children }: { fallback: string; caption: string; children: (speed: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useLiveSpeed(ref);
  const [gl, setGl] = useState<boolean | null>(null);
  useEffect(() => setGl(hasWebGL()), []);
  return (
    <div ref={ref} className="relative h-full overflow-hidden" style={{ background: fallback }}>
      {gl && children(live)}
      <SourceTag {...PAPER} />
      <div className="pointer-events-none absolute bottom-3 left-4 z-10">
        <Caption>{gl === false ? "no WebGL · static fallback" : caption}</Caption>
      </div>
    </div>
  );
}

export function GradientMesh(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`radial-gradient(circle at 30% 40%, ${SIGNAL}, transparent 60%), radial-gradient(circle at 75% 70%, ${KLEIN}, ${INK} 70%)`} caption="<MeshGradient distortion 0.8 swirl 0.15>">
      {(s) => <MeshGradient style={FILL} colors={[SIGNAL, INK, KLEIN, "#E4E4E7"]} distortion={0.8} swirl={0.15} speed={0.4 * s} />}
    </ShaderFrame>
  );
}

export function GrainGradientSpecimen(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`radial-gradient(circle at 20% 80%, ${SIGNAL}, ${INK} 65%)`} caption="<GrainGradient shape corners noise 0.35>">
      {(s) => <GrainGradient style={FILL} colorBack={INK} colors={[SIGNAL, "#ffb38f", KLEIN]} softness={0.6} intensity={0.5} noise={0.35} shape="corners" speed={0.6 * s} />}
    </ShaderFrame>
  );
}

export function DitheringSpecimen(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`radial-gradient(circle, ${SIGNAL} 0 30%, ${INK} 31%)`} caption="<Dithering type 4x4 shape sphere>">
      {(s) => <Dithering style={FILL} colorBack={INK} colorFront={SIGNAL} shape="sphere" type="4x4" size={2} scale={0.6} speed={0.6 * s} />}
    </ShaderFrame>
  );
}

export function LiquidMetalSpecimen(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`linear-gradient(135deg, #d4d4d8, #52525b 50%, ${INK})`} caption="<LiquidMetal shape diamond repetition 2>">
      {(s) => <LiquidMetal style={FILL} colorBack={INK} colorTint="#ffffff" shape="diamond" repetition={2} distortion={0.07} scale={0.55} speed={0.6 * s} />}
    </ShaderFrame>
  );
}

export function GodRaysSpecimen(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`radial-gradient(ellipse at 50% 0%, ${SIGNAL}, ${INK} 70%)`} caption="<GodRays offsetY -0.55 bloom 0.4>">
      {(s) => <GodRays style={FILL} colorBack={INK} colorBloom={SIGNAL} colors={[`${SIGNAL}80`, "#ffb38fcc", "#ffffff", "#E4E4E7"]} offsetY={-0.55} density={0.3} bloom={0.4} intensity={0.8} speed={0.5 * s} />}
    </ShaderFrame>
  );
}

/** Waves is a static pattern in Paper Shaders, so the pointer drives it instead of time. */
export function WavesSpecimen(_: SpecimenProps) {
  const [wave, setWave] = useState({ frequency: 0.5, amplitude: 0.5 });
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    setWave({ frequency: +(0.25 + x * 0.7).toFixed(2), amplitude: +(0.15 + (1 - y) * 0.7).toFixed(2) });
  };
  return (
    <div className="h-full" onPointerMove={onMove}>
      <ShaderFrame fallback={`repeating-linear-gradient(170deg, ${INK} 0 14px, #3f3f46 14px 16px)`} caption={`move pointer · frequency ${wave.frequency} · amplitude ${wave.amplitude}`}>
        {() => <Waves style={FILL} colorBack={INK} colorFront="#E4E4E7" frequency={wave.frequency} amplitude={wave.amplitude} spacing={1.2} proportion={0.1} softness={0} scale={0.6} />}
      </ShaderFrame>
    </div>
  );
}

/* Batch 2: one line each, same frame rules. */
type Shader = { fallback: string; caption: string; render: (speed: number) => ReactNode };
const ORANGE = "#ffb38f";

const BATCH2: Record<string, Shader> = {
  metaballs: {
    fallback: `radial-gradient(circle at 40% 50%, ${SIGNAL} 0 18%, transparent 19%), ${INK}`,
    caption: "<Metaballs count 8 size 0.8>",
    render: (s) => <Metaballs style={FILL} colorBack={INK} colors={[SIGNAL, ORANGE, "#E4E4E7", KLEIN]} count={8} size={0.8} speed={0.8 * s} />,
  },
  warp: {
    fallback: `repeating-conic-gradient(${INK} 0 25%, #27272a 0 50%) 0 0/40px 40px`,
    caption: "<Warp shape checks swirl 0.8>",
    render: (s) => <Warp style={FILL} colors={[INK, SIGNAL, INK, KLEIN]} proportion={0.45} softness={1} distortion={0.25} swirl={0.8} swirlIterations={10} shapeScale={0.1} shape="checks" speed={0.6 * s} />,
  },
  swirl: {
    fallback: `conic-gradient(from 0deg, ${SIGNAL}, ${INK}, ${ORANGE}, ${INK}, ${SIGNAL})`,
    caption: "<Swirl bandCount 4 twist 0.1>",
    render: (s) => <Swirl style={FILL} colorBack={INK} colors={["#E4E4E7", SIGNAL, "#3f1a0a"]} bandCount={4} twist={0.1} center={0.2} proportion={0.5} softness={0} noiseFrequency={0.4} noise={0.2} speed={0.32 * s} />,
  },
  "smoke-ring": {
    fallback: `radial-gradient(circle, transparent 0 22%, #e4e4e7 23% 30%, ${INK} 45%)`,
    caption: "<SmokeRing radius 0.25 thickness 0.65>",
    render: (s) => <SmokeRing style={FILL} colorBack={INK} colors={["#ffffff", SIGNAL]} noiseScale={3} noiseIterations={8} radius={0.25} thickness={0.65} innerShape={0.7} scale={0.8} speed={0.5 * s} />,
  },
  "pulsing-border": {
    fallback: `${INK}`,
    caption: "<PulsingBorder spots 4 bloom 0.25>",
    render: (s) => <PulsingBorder style={FILL} colorBack={INK} colors={[SIGNAL, KLEIN, `${ORANGE}cc`]} roundness={0.25} thickness={0.1} softness={0.75} intensity={0.2} bloom={0.25} spots={4} spotSize={0.5} pulse={0.25} smoke={0.3} smokeSize={0.6} scale={0.7} speed={s} />,
  },
  voronoi: {
    fallback: `radial-gradient(circle at 30% 30%, ${SIGNAL}, #2e0000 70%)`,
    caption: "<Voronoi gap 0.04 distortion 0.4>",
    render: (s) => <Voronoi style={FILL} colors={[SIGNAL, ORANGE]} stepsPerColor={3} colorGlow="#ffffff" colorGap={INK} distortion={0.4} gap={0.04} glow={0} scale={0.5} speed={0.5 * s} />,
  },
  "neuro-noise": {
    fallback: `radial-gradient(circle, ${KLEIN}, ${INK} 70%)`,
    caption: "<NeuroNoise brightness 0.05 contrast 0.3>",
    render: (s) => <NeuroNoise style={FILL} colorFront="#ffffff" colorMid={SIGNAL} colorBack={INK} brightness={0.05} contrast={0.3} speed={0.8 * s} />,
  },
  "color-panels": {
    fallback: `linear-gradient(90deg, ${SIGNAL}, ${KLEIN})`,
    caption: "<ColorPanels density 3 length 1.1>",
    render: (s) => <ColorPanels style={FILL} colorBack={INK} colors={[SIGNAL, ORANGE, KLEIN, "#E4E4E7", "#3f3f46"]} angle1={0} angle2={0} length={1.1} edges={false} blur={0} fadeIn={1} fadeOut={0.3} gradient={0} density={3} scale={0.8} speed={0.5 * s} />,
  },
  spiral: {
    fallback: `repeating-radial-gradient(circle, ${INK} 0 8px, #3f3f46 8px 10px)`,
    caption: "<Spiral density 1 strokeWidth 0.5>",
    render: (s) => <Spiral style={FILL} colorBack={INK} colorFront={SIGNAL} density={1} distortion={0} strokeWidth={0.5} strokeTaper={0} strokeCap={0} noise={0} noiseFrequency={0} softness={0} scale={1} speed={0.6 * s} />,
  },
  "dot-orbit": {
    fallback: `radial-gradient(${SIGNAL} 1px, ${INK} 2px) 0 0/16px 16px`,
    caption: "<DotOrbit spreading 1 stepsPerColor 4>",
    render: (s) => <DotOrbit style={FILL} colorBack={INK} colors={[ORANGE, SIGNAL, "#9a2d00", "#3a1100"]} size={1} sizeRange={0} spreading={1} stepsPerColor={4} speed={1.2 * s} />,
  },
  "simplex-noise": {
    fallback: `linear-gradient(135deg, ${KLEIN}, ${SIGNAL}, #E4E4E7)`,
    caption: "<SimplexNoise stepsPerColor 2>",
    render: (s) => <SimplexNoise style={FILL} colors={[KLEIN, "#E4E4E7", SIGNAL, ORANGE, INK]} stepsPerColor={2} softness={0} scale={0.6} speed={0.5 * s} />,
  },
  "perlin-noise": {
    fallback: `radial-gradient(circle at 60% 40%, ${ORANGE}, ${INK} 70%)`,
    caption: "<PerlinNoise proportion 0.35 octaves 1>",
    render: (s) => <PerlinNoise style={FILL} colorBack={INK} colorFront={ORANGE} proportion={0.35} softness={0.1} octaveCount={1} persistence={1} lacunarity={1.5} speed={0.5 * s} />,
  },
};

export const SHADER_BATCH2: Record<string, (p: SpecimenProps) => ReactNode> = Object.fromEntries(
  Object.entries(BATCH2).map(([id, sh]) => {
    function ShaderSpecimen(_: SpecimenProps) {
      return <ShaderFrame fallback={sh.fallback} caption={sh.caption}>{sh.render}</ShaderFrame>;
    }
    ShaderSpecimen.displayName = `Shader(${id})`;
    return [id, ShaderSpecimen];
  }),
);

/* Batch 3: image filters. The source picture is drawn on a canvas at runtime, so no asset ships. */
function drawSample(kind: "poster" | "mark"): string {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 400;
  const g = c.getContext("2d");
  if (!g) return "";
  if (kind === "mark") {
    // Heatmap reads the shape from alpha: a thick solid mark works best.
    g.fillStyle = "#000000";
    g.beginPath();
    g.roundRect(170, 60, 300, 280, 70);
    g.fill();
    return c.toDataURL("image/png");
  }
  const bg = g.createLinearGradient(0, 0, 640, 400);
  bg.addColorStop(0, "#E4E4E7");
  bg.addColorStop(1, "#a1a1aa");
  g.fillStyle = bg;
  g.fillRect(0, 0, 640, 400);
  g.fillStyle = SIGNAL;
  g.beginPath();
  g.arc(230, 200, 130, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = KLEIN;
  g.fillRect(360, 70, 190, 260);
  g.fillStyle = INK;
  g.font = "bold 64px system-ui, sans-serif";
  g.fillText("Prompting", 150, 370);
  return c.toDataURL("image/png");
}

function useSample(kind: "poster" | "mark") {
  const [src, setSrc] = useState("");
  useEffect(() => setSrc(drawSample(kind)), [kind]);
  return src;
}

/** Pointer x → 0..1, so a static filter can still be felt. */
function usePointerX(initial = 0.5) {
  const [x, setX] = useState(initial);
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setX(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };
  return { x, onPointerMove };
}

type ImageShader = { kind: "poster" | "mark"; fallback: string; caption: (x: number) => string; render: (img: string, speed: number, x: number) => ReactNode };
const POSTER_FALLBACK = `radial-gradient(circle at 36% 50%, ${SIGNAL} 0 20%, transparent 21%), linear-gradient(90deg, #d4d4d8 0 56%, ${KLEIN} 56% 86%, #d4d4d8 86%)`;

const BATCH3: Record<string, ImageShader> = {
  "fluted-glass": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · distortion ${(x).toFixed(2)}`,
    render: (img, _s, x) => <FlutedGlass style={FILL} image={img} fit="cover" colorBack="#00000000" colorShadow="#000000" colorHighlight="#ffffff" shadows={0.25} size={0.5} angle={0} distortionShape="prism" highlights={0.1} shape="lines" distortion={x} shift={0} blur={0} edges={0.25} stretch={0} />,
  },
  "halftone-dots": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · dot size ${(0.2 + x * 0.6).toFixed(2)}`,
    render: (img, _s, x) => <HalftoneDots style={FILL} image={img} fit="cover" colorBack="#f2f1e8" colorFront={INK} size={0.2 + x * 0.6} radius={1.25} contrast={0.4} originalColors={false} inverted={false} grainMixer={0.2} grainOverlay={0.2} grainSize={0.5} grid="hex" type="gooey" />,
  },
  "halftone-cmyk": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · size ${(0.1 + x * 0.3).toFixed(2)}`,
    render: (img, _s, x) => <HalftoneCmyk style={FILL} image={img} fit="cover" colorBack="#fbfaf5" colorC="#00b4ff" colorM="#fc519f" colorY="#ffd800" colorK="#231f20" size={0.1 + x * 0.3} contrast={1} softness={1} grainSize={0.5} grainMixer={0} grainOverlay={0} gridNoise={0.2} floodC={0.15} floodM={0} floodY={0} floodK={0} gainC={0.3} gainM={0} gainY={0.2} gainK={0} type="ink" />,
  },
  "image-dithering": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · pixel size ${Math.round(1 + x * 5)}`,
    render: (img, _s, x) => <ImageDithering style={FILL} image={img} fit="cover" colorFront={SIGNAL} colorBack={INK} colorHighlight="#ffd2bd" type="8x8" size={Math.round(1 + x * 5)} colorSteps={2} originalColors={false} inverted={false} />,
  },
  "lens-distortion": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · swirl ${(x * 0.7).toFixed(2)}`,
    render: (img, _s, x) => <LensDistortion style={FILL} image={img} fit="cover" spread={0.6} bias={1} angle={0} perspective={0.1} count={35} dispersion={1} dispersionShift={0} dispersionColor={0.6} focusCenter={0.8} focusEdges={1} swirl={x * 0.7} noise={0} noiseFrequency={0.25} noiseOffset={0} lensBulge={0} lensCircle={0} grainMixer={0} grainOverlay={0} imageX={0} imageY={0} />,
  },
  "paper-texture": {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: (x) => `move pointer · folds ${x.toFixed(2)}`,
    render: (img, _s, x) => <PaperTexture style={FILL} image={img} fit="cover" colorBack="#d4d4d8" colorPaper="#ffffff" colorShadow="#cccccc" blending={1} distortion={0.75} clip={false} angle={300} seed={4} roughness={0.4} roughnessSize={0.5} roughnessRows={0} fiber={0.4} fiberSize={0.5} folds={x} foldSizeX={1} foldSizeY={1} foldOffsetX={0} foldOffsetY={0} wrinkles={1} wrinkleSize={0.65} crumples={0} crumpleCount={6} drops={0.4} />,
  },
  water: {
    kind: "poster",
    fallback: POSTER_FALLBACK,
    caption: () => "<Water caustic 0.1 waves 0.3>",
    render: (img, s) => <Water style={FILL} image={img} fit="cover" colorBack="#909090" colorHighlight="#ffffff" highlights={0.07} layering={0.5} edges={0.8} waves={0.3} caustic={0.1} size={1} scale={0.9} speed={s} />,
  },
  heatmap: {
    kind: "mark",
    fallback: `radial-gradient(circle, ${SIGNAL}, ${KLEIN} 50%, ${INK} 70%)`,
    caption: () => "<Heatmap contour 0.5 innerGlow 0.5>",
    render: (img, s) => <Heatmap style={FILL} image={img} colorBack={INK} colors={["#0a1a5c", KLEIN, "#3d63ff", "#ffd2bd", ORANGE, SIGNAL]} contour={0.5} angle={0} noise={0} innerGlow={0.5} outerGlow={0.5} scale={0.75} speed={s} />,
  },
};

function ImageShaderSpecimen({ id }: { id: string }) {
  const sh = BATCH3[id];
  const img = useSample(sh.kind);
  const { x, onPointerMove } = usePointerX();
  return (
    <div className="h-full" onPointerMove={onPointerMove}>
      <ShaderFrame fallback={sh.fallback} caption={sh.caption(x)}>{(s) => (img ? sh.render(img, s, x) : null)}</ShaderFrame>
    </div>
  );
}

export function GemSmokeSpecimen(_: SpecimenProps) {
  return (
    <ShaderFrame fallback={`radial-gradient(circle, #fafaf5, #3f3f46 60%, ${INK})`} caption="<GemSmoke shape diamond innerGlow 1>">
      {(s) => <GemSmoke style={FILL} colorBack={INK} colorInner="#ffd2bd" colors={[SIGNAL, "#E4E4E7"]} outerGlow={0.55} innerGlow={1} innerDistortion={0.8} outerDistortion={0.6} offset={0} angle={0} size={0.8} shape="diamond" scale={0.6} speed={s} />}
    </ShaderFrame>
  );
}

export const SHADER_BATCH3: Record<string, (p: SpecimenProps) => ReactNode> = {
  ...Object.fromEntries(
    Object.keys(BATCH3).map((id) => {
      function Specimen(_: SpecimenProps) {
        return <ImageShaderSpecimen id={id} />;
      }
      Specimen.displayName = `ImageShader(${id})`;
      return [id, Specimen];
    }),
  ),
  "gem-smoke": GemSmokeSpecimen,
};
