import { recognitionConstructor, type Recognition } from './recognition';

export type InputLang = 'hi-IN' | 'mr-IN';

export type Heard =
  | { kind: 'speech'; text: string }
  | { kind: 'silence' }
  | { kind: 'cancelled' }
  | { kind: 'error'; reason: 'mic_blocked' | 'offline' | 'unsupported' };

interface ListenOptions {
  lang: InputLang;
  /** How long to wait for the person to start talking. */
  windowMs: number;
  onInterim: (text: string) => void;
  signal: AbortSignal;
}

const MAX_RESTARTS = 20;

/**
 * Listens for one reply. Chrome ends recognition on its own after a short pause,
 * so it is restarted until the window closes. Once the person has started talking,
 * we wait for Chrome's final transcript even if the window has passed.
 */
export function listenOnce({ lang, windowMs, onInterim, signal }: ListenOptions): Promise<Heard> {
  const Ctor = recognitionConstructor();
  if (!Ctor) return Promise.resolve({ kind: 'error', reason: 'unsupported' });

  return new Promise((resolve) => {
    const deadline = Date.now() + windowMs;
    let recognition: Recognition | null = null;
    let lastInterim = '';
    let restarts = 0;
    let settled = false;
    let graceTimer: ReturnType<typeof setTimeout> | undefined;

    const finish = (heard: Heard) => {
      if (settled) return;
      settled = true;
      clearTimeout(windowTimer);
      clearTimeout(graceTimer);
      signal.removeEventListener('abort', onAbort);
      if (recognition) {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        try {
          recognition.abort();
        } catch {
          // Already stopped.
        }
      }
      resolve(heard);
    };

    const onAbort = () => finish({ kind: 'cancelled' });
    signal.addEventListener('abort', onAbort);

    const windowTimer = setTimeout(() => {
      if (!lastInterim) {
        finish({ kind: 'silence' });
        return;
      }
      graceTimer = setTimeout(() => finish({ kind: 'speech', text: lastInterim }), 4000);
    }, windowMs);

    const start = () => {
      if (settled) return;
      const rec = new Ctor();
      recognition = rec;
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) final += result[0].transcript;
          else interim += result[0].transcript;
        }
        if (final.trim()) {
          finish({ kind: 'speech', text: final.trim() });
        } else if (interim.trim()) {
          lastInterim = interim.trim();
          onInterim(lastInterim);
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') {
          finish({ kind: 'error', reason: 'mic_blocked' });
        } else if (event.error === 'network') {
          finish({ kind: 'error', reason: 'offline' });
        }
        // 'no-speech' and 'aborted' end the session; onend decides what happens next.
      };

      rec.onend = () => {
        if (settled) return;
        if (lastInterim) {
          finish({ kind: 'speech', text: lastInterim });
        } else if (Date.now() < deadline && restarts < MAX_RESTARTS) {
          restarts++;
          setTimeout(start, 120);
        } else {
          finish({ kind: 'silence' });
        }
      };

      try {
        rec.start();
      } catch {
        finish({ kind: 'error', reason: 'unsupported' });
      }
    };

    start();
  });
}
