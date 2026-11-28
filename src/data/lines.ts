import type { Line } from './types';

/** Fixed lines: Devanagari for the voice, Roman Hinglish on screen, English subtitle. */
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
  askChange: {
    speak: 'क्या बदलना है?',
    show: 'Kya badalna hai?',
    en: 'What should I change?',
  },
  yesOrNo: {
    speak: 'हाँ या नहीं?',
    show: 'Haan ya nahi?',
    en: 'Yes or no?',
  },
  notUnderstood: {
    speak: 'समझ नहीं आया, फिर से बोलिए।',
    show: 'Samajh nahi aaya, phir se boliye.',
    en: "I didn't catch that. Please say it again.",
  },
  notSearching: {
    speak: 'ठीक है, अभी नहीं ढूँढता।',
    show: 'Theek hai, abhi nahi dhoondhta.',
    en: "Okay, I won't search for now.",
  },
  draftSaved: {
    speak: 'ठीक है, बाद में बोलिए। जो बताया है, वो सेव है।',
    show: 'Theek hai, baad mein boliye. Jo bataya hai, woh save hai.',
    en: "Okay, tell me later. What you've said so far is saved.",
  },
  driverWhere: {
    speak: 'गाड़ी खाली हुई है? किस शहर में?',
    show: 'Gaadi khali hui hai? Kis shehar mein?',
    en: 'Is the truck empty? In which city?',
  },
  noTruckEmpty: {
    speak: 'अभी कोई गाड़ी खाली नहीं है।',
    show: 'Abhi koi gaadi khali nahi hai.',
    en: 'None of your trucks is empty right now.',
  },
  searchStarting: {
    speak: 'ठीक है, ब्रोकर्स को फ़ोन कर रहा हूँ।',
    show: 'Theek hai, brokers ko phone kar raha hoon.',
    en: 'Okay, calling the brokers now.',
  },
} satisfies Record<string, Line>;
