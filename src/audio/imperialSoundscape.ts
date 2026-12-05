import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { RegionId } from '../core/types';

export type FoleyCue =
  | 'brushTick'
  | 'sealStamp'
  | 'bronzeWeightOpen'
  | 'bronzeWeightClose'
  | 'ebonyTally'
  | 'silkBookmark'
  | 'copperRuler'
  | 'tangguAlert';

export interface SoundscapeTelemetry {
  playedCues: FoleyCue[];
  activeRegion: RegionId | null;
  muted: boolean;
  suspended: boolean;
}

type NoiseKind = 'pink' | 'brown';
type Band = { readonly hz: number; readonly q: number };

const BRONZE_MODES = [
  { hz: 587, decayMs: 900, gain: 0.035 },
  { hz: 1109, decayMs: 640, gain: 0.022 },
  { hz: 1786, decayMs: 420, gain: 0.014 },
] as const;

/** 器物声学参数表：模态频率 Hz、Q 值、时长 ms、峰值增益（供单元测试断言）。 */
export const FOLEY_ACOUSTIC_SPECS = {
  brushTick: { durationMs: 75, noise: 'pink', bands: [{ hz: 1650, q: 2.4 }, { hz: 3400, q: 3.2 }], attackMs: 4, gain: 0.34 },
  sealStamp: {
    durationMs: 140,
    thudHz: { from: 118, to: 52 },
    thudGain: 0.3,
    paperMs: 35,
    paperBand: { hz: 2600, q: 1.3 },
    paperGain: 0.22,
    bellDelayMs: 210,
    bellModes: [{ hz: 1318.5, decayMs: 620, gain: 0.012 }, { hz: 1995, decayMs: 380, gain: 0.008 }],
  },
  bronzeWeightOpen: { durationMs: 140, noise: 'pink', sweepHz: { from: 900, to: 2600 }, q: 1.6, gain: 0.26, modeOffsetMs: 110, modes: BRONZE_MODES },
  bronzeWeightClose: { durationMs: 140, noise: 'pink', sweepHz: { from: 2600, to: 900 }, q: 1.6, gain: 0.26, modeOffsetMs: 90, modes: BRONZE_MODES },
  ebonyTally: { durationMs: 26, exciteMs: 4, exciteGain: 0.9, modes: [{ hz: 860, q: 14, gain: 0.09 }, { hz: 1440, q: 18, gain: 0.06 }] },
  silkBookmark: { durationMs: 95, noise: 'pink', bands: [{ hz: 2200, q: 0.9 }, { hz: 5200, q: 1.2 }], attackMs: 18, gain: 0.16 },
  copperRuler: { durationMs: 110, noise: 'pink', bands: [{ hz: 3100, q: 4 }], sweep: 0.86, attackMs: 10, gain: 0.28, mode: { hz: 2240, decayMs: 260, gain: 0.01 } },
  tangguAlert: { strikesMs: [0, 230, 500], fromHz: 104, toHz: 55, glideMs: 180, decayMs: 460, gains: [0.24, 0.19, 0.15], overtoneRatio: 1.58, skin: { hz: 320, q: 0.8, ms: 60 } },
} as const;

/** 四城空气底韵：峰值增益 <= 0.016，swellHz 为潮/风起伏的 LFO 频率。 */
export const REGION_AMBIENCE_SPECS = {
  suzhou: { noise: 'pink', filter: 'lowpass', hz: 900, q: 0.5, swellHz: 0.18, gain: 0.01 },
  yanan: { noise: 'brown', filter: 'bandpass', hz: 420, q: 0.7, swellHz: 0.07, gain: 0.014 },
  ningyuan: { noise: 'brown', filter: 'lowpass', hz: 260, q: 0.6, swellHz: 0.11, gain: 0.016 },
  yuegang: { noise: 'pink', filter: 'bandpass', hz: 600, q: 0.5, swellHz: 0.09, gain: 0.012 },
} as const satisfies Record<RegionId, { noise: NoiseKind; filter: BiquadFilterType; hz: number; q: number; swellHz: number; gain: number }>;

const MASTER_GAIN = 0.9;
const MAX_TELEMETRY = 128;

const quiet = (p: unknown): void => {
  void Promise.resolve(p).catch(() => undefined);
};

const prefersReducedMotion = (): boolean => {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

const defaultContextFactory = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Ctor ? new Ctor() : null;
};

const softClipCurve = (): Float32Array<ArrayBuffer> => {
  const n = 1024;
  const curve = new Float32Array(n);
  const k = Math.tanh(1.6);
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * 1.6) / k;
  }
  return curve;
};

const envelope = (p: AudioParam, t: number, peak: number, attack: number, dur: number): void => {
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(peak, t + attack);
  p.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.005));
};

export class ImperialSoundscapeEngine {
  private readonly factory: () => AudioContext | null;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly noise: Partial<Record<NoiseKind, AudioBuffer>> = {};
  private ambience: { src: AudioBufferSourceNode; lfo: OscillatorNode; amp: GainNode } | null = null;
  private readonly telemetry: SoundscapeTelemetry = { playedCues: [], activeRegion: null, muted: false, suspended: false };
  private contextFailed = false;
  private disposed = false;

  constructor(createContext?: () => AudioContext | null) {
    this.factory = createContext ?? defaultContextFactory;
  }

  play(cue: FoleyCue): void {
    if (this.disposed) return;
    this.telemetry.playedCues.push(cue);
    if (this.telemetry.playedCues.length > MAX_TELEMETRY) this.telemetry.playedCues.shift();
    if (this.telemetry.muted || this.telemetry.suspended) return;
    const a = this.audio();
    if (!a) return;
    try {
      if (a.ctx.state === 'suspended') quiet(a.ctx.resume());
      this.schedule(cue, a.ctx, a.out, a.ctx.currentTime + 0.005);
    } catch {
      /* 兼容层缺节点时静默降级，仅保留遥测 */
    }
  }

  setRegionAmbience(region: RegionId | null): void {
    if (this.disposed) return;
    this.telemetry.activeRegion = region;
    this.stopAmbience();
    if (!region || prefersReducedMotion()) return;
    const a = this.audio();
    if (!a) return;
    try {
      const s = REGION_AMBIENCE_SPECS[region];
      const { ctx, out } = a;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx, s.noise);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = s.filter;
      filter.frequency.value = s.hz;
      filter.Q.value = s.q;
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(s.gain * 0.65, t + 2.4);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = s.swellHz;
      const depth = ctx.createGain();
      depth.gain.value = s.gain * 0.35;
      lfo.connect(depth);
      depth.connect(amp.gain);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(out);
      src.start(t);
      lfo.start(t);
      this.ambience = { src, lfo, amp };
    } catch {
      this.ambience = null;
    }
  }

  setMuted(muted: boolean): void {
    this.telemetry.muted = muted;
    try {
      if (this.ctx && this.master) this.master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.03);
    } catch {
      /* noop */
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.telemetry.muted);
    return this.telemetry.muted;
  }

  setDocumentHidden(hidden: boolean): void {
    this.telemetry.suspended = hidden;
    try {
      if (this.ctx) quiet(hidden ? this.ctx.suspend() : this.ctx.resume());
    } catch {
      /* noop */
    }
  }

  getTelemetry(): SoundscapeTelemetry {
    return { ...this.telemetry, playedCues: [...this.telemetry.playedCues] };
  }

  dispose(): void {
    this.stopAmbience();
    try {
      if (this.ctx) quiet(this.ctx.close());
    } catch {
      /* noop */
    }
    this.ctx = null;
    this.master = null;
    this.disposed = true;
  }

  private audio(): { ctx: AudioContext; out: GainNode } | null {
    if (this.disposed || this.contextFailed) return null;
    if (!this.ctx) {
      try {
        const ctx = this.factory();
        if (!ctx) {
          this.contextFailed = true;
          return null;
        }
        const limiter = ctx.createWaveShaper();
        limiter.curve = softClipCurve();
        limiter.oversample = '2x';
        const master = ctx.createGain();
        master.gain.value = this.telemetry.muted ? 0 : MASTER_GAIN;
        master.connect(limiter);
        limiter.connect(ctx.destination);
        this.ctx = ctx;
        this.master = master;
      } catch {
        this.contextFailed = true;
        this.ctx = null;
        this.master = null;
        return null;
      }
    }
    return this.master ? { ctx: this.ctx, out: this.master } : null;
  }

  private noiseBuffer(ctx: AudioContext, kind: NoiseKind): AudioBuffer {
    const cached = this.noise[kind];
    if (cached) return cached;
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      if (kind === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        d[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      } else {
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.5;
      }
    }
    this.noise[kind] = buf;
    return buf;
  }

  private burst(ctx: AudioContext, out: AudioNode, t: number, kind: NoiseKind, durMs: number, bands: readonly Band[], peak: number, attackMs = 3, sweep = 1): void {
    const dur = durMs / 1000;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, kind);
    src.loop = true;
    const env = ctx.createGain();
    envelope(env.gain, t, peak, attackMs / 1000, dur);
    for (const b of bands) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = b.q;
      f.frequency.setValueAtTime(b.hz, t);
      if (sweep !== 1) f.frequency.exponentialRampToValueAtTime(b.hz * sweep, t + dur);
      src.connect(f);
      f.connect(env);
    }
    env.connect(out);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.03);
  }

  private mode(ctx: AudioContext, out: AudioNode, t: number, hz: number, decayMs: number, peak: number, type: OscillatorType = 'sine', glideTo?: number, glideMs?: number): void {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + (glideMs ?? decayMs) / 1000);
    const g = ctx.createGain();
    envelope(g.gain, t, peak, 0.002, decayMs / 1000);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + decayMs / 1000 + 0.03);
  }

  private schedule(cue: FoleyCue, ctx: AudioContext, out: AudioNode, t: number): void {
    const F = FOLEY_ACOUSTIC_SPECS;
    switch (cue) {
      case 'brushTick':
      case 'silkBookmark': {
        const s = F[cue];
        this.burst(ctx, out, t, s.noise, s.durationMs, s.bands, s.gain, s.attackMs);
        return;
      }
      case 'sealStamp': {
        const s = F.sealStamp;
        this.mode(ctx, out, t, s.thudHz.from, s.durationMs + 60, s.thudGain, 'sine', s.thudHz.to, s.durationMs);
        this.mode(ctx, out, t, s.thudHz.from * 1.5, s.durationMs, s.thudGain * 0.3, 'triangle', s.thudHz.to * 1.5, s.durationMs);
        this.burst(ctx, out, t + 0.004, 'pink', s.paperMs, [s.paperBand], s.paperGain);
        const bt = t + s.bellDelayMs / 1000;
        for (const m of s.bellModes) this.mode(ctx, out, bt, m.hz, m.decayMs, m.gain);
        return;
      }
      case 'bronzeWeightOpen':
      case 'bronzeWeightClose': {
        const s = F[cue];
        this.burst(ctx, out, t, s.noise, s.durationMs, [{ hz: s.sweepHz.from, q: s.q }], s.gain, 12, s.sweepHz.to / s.sweepHz.from);
        const mt = t + s.modeOffsetMs / 1000;
        for (const m of s.modes) this.mode(ctx, out, mt, m.hz, m.decayMs, m.gain);
        return;
      }
      case 'ebonyTally': {
        const s = F.ebonyTally;
        this.burst(ctx, out, t, 'pink', s.exciteMs, s.modes, s.exciteGain, 0.5);
        for (const m of s.modes) this.mode(ctx, out, t, m.hz, s.durationMs, m.gain);
        return;
      }
      case 'copperRuler': {
        const s = F.copperRuler;
        this.burst(ctx, out, t, s.noise, s.durationMs, s.bands, s.gain, s.attackMs, s.sweep);
        this.mode(ctx, out, t + 0.02, s.mode.hz, s.mode.decayMs, s.mode.gain);
        return;
      }
      case 'tangguAlert': {
        const s = F.tangguAlert;
        s.strikesMs.forEach((ms, i) => {
          const st = t + ms / 1000;
          const g = s.gains[i] ?? 0.12;
          this.mode(ctx, out, st, s.fromHz, s.decayMs, g, 'sine', s.toHz, s.glideMs);
          this.mode(ctx, out, st, s.fromHz * s.overtoneRatio, s.decayMs * 0.4, g * 0.18, 'sine', s.toHz * s.overtoneRatio, s.glideMs);
          this.burst(ctx, out, st, 'brown', s.skin.ms, [{ hz: s.skin.hz, q: s.skin.q }], g * 1.6, 1);
        });
      }
    }
  }

  private stopAmbience(): void {
    const amb = this.ambience;
    this.ambience = null;
    if (!amb || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      amb.amp.gain.cancelScheduledValues(t);
      amb.amp.gain.setTargetAtTime(0, t, 0.4);
      amb.src.stop(t + 1.6);
      amb.lfo.stop(t + 1.6);
    } catch {
      /* noop */
    }
  }
}

const CONTROL_SELECTOR = '[data-hotzone], button, [role="button"], [role="slider"]';
const CUE_RULES: ReadonlyArray<readonly [RegExp, FoleyCue]> = [
  [/合卷归案/, 'silkBookmark'],
  [/用印颁行|seal/, 'sealStamp'],
  [/合卷/, 'bronzeWeightClose'],
  [/展卷/, 'bronzeWeightOpen'],
  [/营造志|chronicle/, 'copperRuler'],
  [/二五成|半数|足额|暂停|常速|疾行|催驿|ratio|speed/, 'ebonyTally'],
  [/急报|溯源|舆图|朝堂政务|天工格物|原案|苏州|延安|宁远|月港|drawer|alert|craft|source|map|region/, 'silkBookmark'],
  [/proposal|option|准拟|留中|宽限|严旨|急拨|核额|拨银|发银|宽引|舟师/, 'brushTick'],
];

export function classifyInteractionCue(target: Element | null): FoleyCue | null {
  if (!target || typeof target.closest !== 'function') return null;
  const el = target.closest(CONTROL_SELECTOR);
  if (!el) return null;
  if (el.getAttribute('role') === 'slider') return 'copperRuler';
  const sources = [el.getAttribute('data-hotzone'), el.getAttribute('aria-label'), el.getAttribute('class'), el.textContent];
  for (const raw of sources) {
    if (!raw) continue;
    const s = raw.toLowerCase();
    for (const [re, cue] of CUE_RULES) if (re.test(s)) return cue;
  }
  return null;
}

export function useImperialSoundscape(
  stageRef: RefObject<HTMLElement | null>,
  state: { region: RegionId; alertKey: string | null; sealedKey: string | null; surface?: string },
): { muted: boolean; toggleMute: () => boolean } {
  const engineRef = useRef<ImperialSoundscapeEngine | null>(null);
  const lastAlertRef = useRef<string | null>(state.alertKey);
  const lastSealedRef = useRef<string | null>(state.sealedKey);
  const [muted, setMutedState] = useState(false);

  const getEngine = useCallback((): ImperialSoundscapeEngine => {
    if (!engineRef.current) engineRef.current = new ImperialSoundscapeEngine();
    return engineRef.current;
  }, []);

  const toggleMute = useCallback((): boolean => {
    const next = getEngine().toggleMute();
    setMutedState(next);
    return next;
  }, [getEngine]);

  useEffect(() => () => {
    engineRef.current?.dispose();
    engineRef.current = null;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const onClick = (event: MouseEvent): void => {
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest(CONTROL_SELECTOR) ?? null;
      if (control?.getAttribute('aria-disabled') === 'true' || (control as HTMLButtonElement | null)?.disabled) return;
      const cue = classifyInteractionCue(target);
      // sealStamp 由 state.sealedKey 事务成功变化精确驱动，避免校验失败误响
      if (cue && cue !== 'sealStamp') getEngine().play(cue);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      toggleMute();
    };
    const onVisibility = (): void => {
      getEngine().setDocumentHidden(document.hidden);
    };
    stage.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();
    return () => {
      stage.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stageRef, getEngine, toggleMute, state.surface]);

  useEffect(() => {
    getEngine().setRegionAmbience(state.region);
  }, [state.region, getEngine]);

  useEffect(() => {
    const key = state.alertKey;
    if (key && key !== lastAlertRef.current) getEngine().play('tangguAlert');
    lastAlertRef.current = key;
  }, [state.alertKey, getEngine]);

  useEffect(() => {
    const key = state.sealedKey;
    if (key && key !== lastSealedRef.current) getEngine().play('sealStamp');
    lastSealedRef.current = key;
  }, [state.sealedKey, getEngine]);

  return { muted, toggleMute };
}
