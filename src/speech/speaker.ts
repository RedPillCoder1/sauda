import { splitForSpeech } from './split';

let hindiVoice: SpeechSynthesisVoice | null = null;

// Chrome drops utterances that get garbage collected before they finish,
// which means their end event never fires. Holding a reference prevents that.
const inFlight = new Set<SpeechSynthesisUtterance>();

function chooseHindiVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const hindi = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('hi'));
  return hindi.find((v) => /google/i.test(v.name)) ?? hindi[0] ?? null;
}

/** Waits for the browser's voice list (it often arrives late) and picks a Hindi voice. */
export function loadHindiVoice(timeoutMs = 3000): Promise<SpeechSynthesisVoice | null> {
  if (!('speechSynthesis' in window)) return Promise.resolve(null);
  const synth = window.speechSynthesis;

  return new Promise((resolve) => {
    const tryPick = () => {
      const voices = synth.getVoices();
      if (voices.length === 0) return false;
      hindiVoice = chooseHindiVoice(voices);
      return true;
    };
    if (tryPick()) {
      resolve(hindiVoice);
      return;
    }
    const finish = () => {
      synth.removeEventListener('voiceschanged', onChange);
      clearTimeout(timer);
      resolve(hindiVoice);
    };
    const onChange = () => {
      if (tryPick()) finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    synth.addEventListener('voiceschanged', onChange);
  });
}

/** Must run inside a click: browsers only allow speech after a user gesture. */
export function unlockSpeech(): void {
  if (!('speechSynthesis' in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  synth.resume();
  const silent = new SpeechSynthesisUtterance(' ');
  silent.volume = 0;
  synth.speak(silent);
}

function speakPiece(text: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'hi-IN';
    if (hindiVoice) utterance.voice = hindiVoice;
    utterance.rate = 0.95;

    // If the end event never arrives, move on after a generous estimate.
    const fallback = setTimeout(done, Math.min(1500 + text.length * 110, 20000));
    function done() {
      clearTimeout(fallback);
      signal.removeEventListener('abort', done);
      inFlight.delete(utterance);
      resolve();
    }
    utterance.onend = done;
    utterance.onerror = done;
    signal.addEventListener('abort', done);

    inFlight.add(utterance);
    window.speechSynthesis.speak(utterance);
  });
}

export type SpeakResult = 'done' | 'interrupted';

/** Speaks Devanagari text piece by piece. Aborting the signal stops it at once. */
export async function speak(text: string, signal: AbortSignal): Promise<SpeakResult> {
  if (!('speechSynthesis' in window)) return 'done';
  const stop = () => window.speechSynthesis.cancel();
  signal.addEventListener('abort', stop);
  try {
    for (const piece of splitForSpeech(text)) {
      if (signal.aborted) break;
      await speakPiece(piece, signal);
    }
  } finally {
    signal.removeEventListener('abort', stop);
  }
  return signal.aborted ? 'interrupted' : 'done';
}
