import type { Line } from '../data/types';
import { listenOnce, type Heard, type InputLang } from './listener';
import { recognitionConstructor } from './recognition';
import { loadHindiVoice, speak, unlockSpeech, type SpeakResult } from './speaker';
import { unlockAudio } from './ringtone';
import { initialProblems, requestMicrophone, watchMicPermission, type Problem } from './support';

export type Phone = 'driver' | 'owner';
export type { Heard, InputLang, Problem };

export interface Entry {
  id: number;
  who: 'sauda' | 'person';
  line?: Line;
  text?: string;
}

export interface VoiceState {
  started: boolean;
  speaking: Phone | null;
  listening: Phone | null;
  interim: string;
  inputLang: InputLang;
  problems: Problem[];
  log: Record<Phone, Entry[]>;
}

/** Short gap after Sauda stops talking, so the mic doesn't catch the end of its own voice. */
const ECHO_GAP_MS = 250;
const DEFAULT_WINDOW_MS = 8000;
const DEBUG_WINDOW_MS = 60000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function waitOrAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}

/**
 * One place that owns the microphone and the speaker for both phones.
 * Only one phone listens at a time, and the mic is never open while Sauda speaks.
 */
class VoiceEngine {
  readonly debug = new URLSearchParams(window.location.search).has('debug');
  private state: VoiceState = {
    started: false,
    speaking: null,
    listening: null,
    interim: '',
    inputLang: 'hi-IN',
    problems: initialProblems(),
    log: { driver: [], owner: [] },
  };
  private subscribers = new Set<() => void>();
  private speakControl: AbortController | null = null;
  private listenControl: AbortController | null = null;
  private typedReply: { phone: Phone; deliver: (text: string) => void } | null = null;
  private nextId = 1;
  /** While halted (during a reset), every say and listen ends at once, so running flows wind down. */
  private halted = false;

  constructor() {
    window.addEventListener('online', () => this.setProblem('offline', false));
    window.addEventListener('offline', () => this.setProblem('offline', true));
  }

  subscribe = (fn: () => void) => {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  };

  getSnapshot = () => this.state;

  private update(patch: Partial<VoiceState>) {
    this.state = { ...this.state, ...patch };
    this.subscribers.forEach((fn) => fn());
  }

  private setProblem(problem: Problem, present: boolean) {
    const has = this.state.problems.includes(problem);
    if (present && !has) this.update({ problems: [...this.state.problems, problem] });
    if (!present && has) this.update({ problems: this.state.problems.filter((p) => p !== problem) });
  }

  private addEntry(phone: Phone, entry: Omit<Entry, 'id'>) {
    const log = { ...this.state.log, [phone]: [...this.state.log[phone], { ...entry, id: this.nextId++ }] };
    this.update({ log });
  }

  /** Runs on the "Shuru karein" click: unlocks speech and sound, asks for the mic, loads the Hindi voice. */
  async start(): Promise<void> {
    unlockSpeech();
    unlockAudio();
    const hasRecognition = recognitionConstructor() !== null;
    const [micAllowed, voice] = await Promise.all([
      hasRecognition ? requestMicrophone() : Promise.resolve(true),
      loadHindiVoice(),
    ]);
    this.setProblem('mic_blocked', !micAllowed);
    this.setProblem('no_hindi_voice', voice === null);
    if (hasRecognition) void watchMicPermission((blocked) => this.setProblem('mic_blocked', blocked));
    this.update({ started: true });
  }

  setInputLang(inputLang: InputLang) {
    this.update({ inputLang });
  }

  /** Sauda speaks a line on one phone. The mic stays closed until it finishes. */
  async say(phone: Phone, line: Line): Promise<SpeakResult> {
    if (this.halted) return 'interrupted';
    this.stopListening();
    this.speakControl?.abort();
    const control = new AbortController();
    this.speakControl = control;
    this.addEntry(phone, { who: 'sauda', line });
    this.update({ speaking: phone });

    const result = await speak(line.speak, control.signal);
    if (this.speakControl === control) {
      this.speakControl = null;
      this.update({ speaking: null });
    }
    return result;
  }

  /** Opens the mic on one phone and waits for a reply, silence, or a typed reply in debug mode. */
  listen(phone: Phone, windowMs = DEFAULT_WINDOW_MS): Promise<Heard> {
    if (this.halted) return Promise.resolve({ kind: 'cancelled' });
    this.stopListening();
    const control = new AbortController();
    this.listenControl = control;
    this.update({ listening: phone, interim: '' });

    const typed = new Promise<Heard>((resolve) => {
      this.typedReply = { phone, deliver: (text) => resolve({ kind: 'speech', text }) };
    });

    const spoken = (async (): Promise<Heard> => {
      await wait(ECHO_GAP_MS);
      if (control.signal.aborted) return { kind: 'cancelled' };
      if (recognitionConstructor()) {
        const heard = await listenOnce({
          lang: this.state.inputLang,
          windowMs: this.debug ? Math.max(windowMs, DEBUG_WINDOW_MS) : windowMs,
          onInterim: (interim) => this.update({ interim }),
          signal: control.signal,
        });
        if (!this.debug || heard.kind === 'speech' || heard.kind === 'cancelled') return heard;
        if (heard.kind === 'error' && heard.reason !== 'unsupported') this.setProblem(heard.reason, true);
      }
      // Recognition is missing or failed: in debug mode a typed reply can still answer.
      await waitOrAbort(this.debug ? DEBUG_WINDOW_MS : windowMs, control.signal);
      return control.signal.aborted ? { kind: 'cancelled' } : { kind: 'silence' };
    })();

    return Promise.race([spoken, typed]).then((heard) => {
      control.abort();
      if (this.listenControl === control) {
        this.listenControl = null;
        this.typedReply = null;
        this.update({ listening: null, interim: '' });
      }
      if (heard.kind === 'speech') this.addEntry(phone, { who: 'person', text: heard.text });
      if (heard.kind === 'error' && heard.reason !== 'unsupported') this.setProblem(heard.reason, true);
      return heard;
    });
  }

  /** Says a line, then listens. Tapping the mic during the line skips straight to listening. */
  async ask(phone: Phone, line: Line, windowMs = DEFAULT_WINDOW_MS): Promise<Heard> {
    await this.say(phone, line);
    return this.listen(phone, windowMs);
  }

  /** Feeds typed text in place of speech. Returns false if that phone isn't listening. */
  typeReply(phone: Phone, text: string): boolean {
    if (this.typedReply?.phone !== phone) return false;
    this.typedReply.deliver(text);
    return true;
  }

  interrupt() {
    this.speakControl?.abort();
  }

  stopListening() {
    this.listenControl?.abort();
  }

  /** First half of a reset: stop talking and listening, and refuse anything new. */
  halt() {
    this.halted = true;
    this.interrupt();
    this.stopListening();
  }

  /** Second half of a reset, once the old flow has ended: clear both phones and carry on. */
  resume() {
    this.halted = false;
    this.update({ log: { driver: [], owner: [] }, interim: '', speaking: null, listening: null });
  }
}

export const voice = new VoiceEngine();
