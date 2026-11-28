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
  notClear: {
    speak: 'आवाज़ साफ़ नहीं आई, फिर से बोलिए।',
    show: 'Awaaz saaf nahi aayi, phir se boliye.',
    en: "That wasn't clear. Please say it again.",
  },
  notClearPick: {
    speak: 'आवाज़ साफ़ नहीं आई। नीचे से चुन लीजिए, या फिर से बोलिए।',
    show: 'Awaaz saaf nahi aayi. Neeche se chun lijiye, ya phir se boliye.',
    en: "That wasn't clear. Pick one below, or say it again.",
  },
  notSearching: {
    speak: 'ठीक है, अभी नहीं ढूँढता।',
    show: 'Theek hai, abhi nahi dhoondhta.',
    en: "Okay, I won't search for now.",
  },
  draftSaved: {
    speak: 'कोई बात नहीं, बाद में बोलें। जो बताया है, वो सेव है।',
    show: 'Koi baat nahi, baad mein bolein. Jo bataya hai, woh save hai.',
    en: "No problem, tell me later. What you've said so far is saved.",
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
  nextOffer: {
    speak: 'अगला ऑफ़र सुनाऊँ?',
    show: 'Agla offer sunaun?',
    en: 'Shall I tell you the next offer?',
  },
  noMoreOffers: {
    speak: 'ठीक है। और कोई सही ऑफ़र नहीं है, अभी बुक नहीं कर रहा।',
    show: 'Theek hai. Aur koi sahi offer nahi hai, abhi book nahi kar raha.',
    en: "Okay. There are no other good offers, so I'm not booking anything for now.",
  },
  notBookingYet: {
    speak: 'ठीक है, अभी बुक नहीं कर रहा। बुक करना हो तो बोलिए।',
    show: 'Theek hai, abhi book nahi kar raha. Book karna ho to boliye.',
    en: "Okay, I'm not booking yet. Just say so when you want to book.",
  },
  noOffers: {
    speak: 'कोई लोड नहीं मिला। फ़्लोर कम करूँ, या तीस मिनट बाद फिर कोशिश करूँ?',
    show: 'Koi load nahi mila. Floor kam karun, ya 30 minute baad phir try karun?',
    en: 'No load found. Shall I lower the floor, or try again in 30 minutes?',
  },
  retryLater: {
    speak: 'ठीक है, तीस मिनट बाद फिर कोशिश करूँगा।',
    show: 'Theek hai, 30 minute baad phir try karunga.',
    en: "Okay, I'll try again in 30 minutes.",
  },
  alreadyBooked: {
    speak: 'लोड बुक हो चुका है।',
    show: 'Load book ho chuka hai.',
    en: 'The load is already booked.',
  },
  searchStarting: {
    speak: 'ठीक है, ब्रोकर्स को फ़ोन कर रहा हूँ।',
    show: 'Theek hai, brokers ko phone kar raha hoon.',
    en: 'Okay, calling the brokers now.',
  },
} satisfies Record<string, Line>;
