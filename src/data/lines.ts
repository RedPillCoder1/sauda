import type { Line } from './types';

/** Everything Sauda says: Devanagari for the voice, Roman Hinglish on screen, English subtitle. */
export const lines = {
  greeting: {
    speak: 'नमस्ते, मैं सौदा हूँ। बोलिए, मैं सुन रहा हूँ।',
    show: 'Namaste, main Sauda hoon. Boliye, main sun raha hoon.',
    en: 'Hello, I am Sauda. Go ahead, I am listening.',
  },
  heard: {
    speak: 'ठीक है, मैंने सुन लिया।',
    show: 'Theek hai, maine sun liya.',
    en: 'Okay, I heard you.',
  },
} satisfies Record<string, Line>;
