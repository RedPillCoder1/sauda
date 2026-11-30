# Sauda

**One sentence and one yes: a voice agent that finds a small truck owner his next return load, in Hindi.**

Finding a return load today means filling forms on load apps, typing and scrolling in WhatsApp groups, or calling broker after broker. With Sauda, the driver says the truck is empty and the owner says one sentence instead. Sauda fills in the request, reads it back, asks brokers and other owners on the Sauda app, phones the rest only when needed, bargains within his floor and books only on his spoken yes.

![Sauda: the driver's phone and the owner's phone side by side, with the broker offers ranked](docs/sauda-screen.png)

- **Demo video (2:39):** https://youtu.be/QN-AlVstCIo
- **Live demo:** https://redpillcoder1.github.io/sauda/ (open in Google Chrome)
- **Pitch deck:** [docs/sauda-pitch-deck.pdf](docs/sauda-pitch-deck.pdf)

Built for the India Runs on Voice hackathon, theme: Livelihoods and small business.

## The problem

- After every delivery, a small fleet owner needs a load for the way back. Today he fills forms on load apps (from, to, truck type, weight, date, rate), types and scrolls in WhatsApp load groups, or calls broker after broker. Trucks can wait two to five days for a return load on many routes.
- An estimated 25 to 30 percent of truck return trips in India run empty. An empty trip either costs the owner or doubles his customer's fare.
- India has about 1.25 crore trucks run by about 35 lakh operators, and around 75 percent of those operators own fewer than five trucks. They are the people Sauda is for.

<sub>Sources: waiting times from IFTRT, reported by [Autocar Pro](https://www.autocarpro.in/news/truck-rentals-fell-3-4-on-key-routes-during-first-half-of-july-iftrt-127552) (July 2025); empty return trips from a KPMG estimate quoted by [ClickPost](https://www.clickpost.ai/blog/logistics-cost-statistics-india) (November 2026); trucks and operators from [Redseer](https://redseer.com/articles/unlocking-growth-in-indias-fragmented-trucking-sector/) (December 2024). All are estimates.</sub>

## How it works

The demo shows two phones side by side: the driver's and the owner's.

| Step | Who | What is said | In English |
|---|---|---|---|
| 1 | Driver | "Gaadi khali ho gayi, Delhi mein." | The truck is empty, in Delhi. |
| 2 | Sauda to driver | "Theek hai, Ramesh ji ko bata raha hoon." | Okay, I'm letting Ramesh ji know. |
| 3 | Sauda calls the owner | "MH31-4521 Delhi mein khali hai. Wapas load dhoondhun?" | MH31-4521 is empty in Delhi. Shall I find a return load? |
| 4 | Owner | "Haan, Nagpur ka load, kal subah tak, 45 hazaar se kam nahi." | Yes, a load to Nagpur, by tomorrow morning, nothing under 45,000. |
| 5 | Sauda | "Delhi se Nagpur, 20 ton, kal subah 8 baje tak, kam se kam 45,000. Shuru karun?" | Reads the whole request back and asks before starting. |
| 6 | Sauda | Asks brokers and owners on the Sauda network in the app, all at once. Phones the brokers who aren't on Sauda only if nothing meets the floor. | |
| 7 | Sauda | Bargains, flags risky offers and ranks the rest: "Sharma Roadlines, 48,500, kal subah 6 baje Okhla se loading. Book karun?" | |
| 8 | Owner | "Haan, book karo." | |
| 9 | Sauda to driver | "Load mil gaya. Kal subah 6 baje Okhla mein Sharma Roadlines pahunchna hai. Nagpur ka load hai." | Where and when to load, and where it goes. |

Every spoken line is stored three ways: Devanagari for the Hindi voice, Roman Hinglish on screen, and an English subtitle.

### Rules Sauda always follows

- **Nothing is booked without a clear yes.** "Chalo dekhte hain" or "ji, sochna padega" get "Haan ya nahi?", never a booking.
- **The floor price is never said to a broker.** Sauda counters at most twice, 5 to 8 percent above the best offer so far, and never agrees to pay upfront.
- **Red flags:** an offer more than 25 percent above the route's usual fare, or any request for an advance. Red-flagged offers are shown but never put to the owner.
- **Late loads** (loading after the owner's time) are marked and ranked below every on-time offer. **A broker who won't name a rate** is asked once, then marked "Owner check needed" and left unranked.
- **Every request opens by saying it is an AI assistant** acting for a named owner.

### Sauda network first, phone as the fallback

Brokers and owners who are on Sauda get the request in the app: answered in seconds, at no telephony cost. Only those not on Sauda yet get a phone call, and only when nothing in the network meets the floor, or after 60 seconds. Owners can also trade with owners: in the demo, Patil Transport passes on an overflow load from his own contract. It works from day one with the brokers an owner already uses, and every broker who joins moves from a paid phone call to a free in-app request.

## Run it

You need Google Chrome and an internet connection: Chrome's speech recognition runs online.

### With Docker (recommended)

```bash
docker compose up --build
```

Open http://localhost:8080 in Chrome and click **Shuru karein**. No keys are needed.

### Without Docker

Node 22.9 or newer:

```bash
npm ci
npm run dev
```

Open the address Vite prints. `npm test` runs the 153 unit tests.

### Trying it

1. Click **Shuru karein** and allow the microphone.
2. Tap **Bolo** on the driver's phone and say "Gaadi khali ho gayi, Delhi mein".
3. When the owner's phone rings, click **Answer**, then say "Haan, Nagpur ka load, kal subah tak, 45 hazaar se kam nahi".
4. Say "haan" after the readback, and "haan, book karo" to the offer.

The **Market** switch in the toolbar replays the story in three conditions: **Normal market** (the network finds a load), **Low market** (falls back to phone calls and ends with two part loads that fill the truck) and **No offers**. **Reset demo** starts again at any point. Speech input can be Hindi or Marathi.

To test without speaking, add `?debug=1` to the address: a text box under each phone stands in for the microphone.

## Demo mode and live mode

Everything runs in **demo mode** by default: understanding is rule-based and the brokers are scripted, so every run is repeatable and no key is needed.

**Live mode** is optional. With a [Groq](https://groq.com) API key, Sauda's server uses a language model for two things only:

- **Harder sentences.** When the rules find fewer than three details in a longer sentence, the model rewrites it into simple Hinglish that the rules then read. The rules still decide, and the readback and price checks still apply.
- **More natural brokers.** Broker lines are reworded so every call sounds different. A rewrite that changes any number is thrown away, so prices, flags and the bargaining stay exactly as scripted.

To turn it on, copy `.env.example` to `.env`, paste your key, run `docker compose up --build` (or `npm run serve`), and pick **Live** in the toolbar. The key stays on the server and never reaches the browser. Without a key, the switch shows "key not set" and nothing else changes. The hosted demo always runs in demo mode.

## When things go wrong

| Situation | What Sauda does |
|---|---|
| Noise or an off-topic reply | "Awaaz saaf nahi aayi, phir se boliye." After two misses, tap options appear for that field. |
| Silence | Asks once more, then keeps a draft: "Koi baat nahi, baad mein bolein." Tapping the mic picks it up again. |
| A misheard number | "Pakka 4,500? Ya 45,000?" when a fare is under half or over double the route's usual fare. |
| A time that has passed, or a load heavier than the truck | Asks again with a suggestion. |
| A city that could be two | "Jaipur ya Raipur?" |
| A yes with a correction | "Haan, par 50 hazaar" changes the fare and reads the request back again. |
| No offers | "Koi load nahi mila. Floor kam karun, ya 30 minute baad phir try karun?" |
| Mixed Hindi, Marathi and English | "उद्या सकाळी नागपूरचा load" and "load for Nagpur tomorrow morning" are both understood. |
| Not Chrome, mic blocked, no internet | A clear notice explains what to do. |

## How it's built

A React and TypeScript web app, with a small Node server for Docker and live mode.

| Folder | What it holds |
|---|---|
| `src/speech` | Listening and speaking with Chrome's speech APIs: turn-taking, interrupting, the ringtone |
| `src/understand` | Rule-based reading of Hindi, Marathi and English: cities, amounts, times, yes and no, the driver's report |
| `src/flow` | One state machine that every screen is drawn from, and the conversations built on it |
| `src/brokers` | Bargaining rules, red flags, ranking, part loads, scripted broker calls and the network-first order |
| `src/live` | The browser side of live mode |
| `src/ui` | The two phones and everything on them |
| `server` | Serves the app and, with a key, the two live-mode endpoints |

The state machine moves through: idle, driver reported, ringing, asking, readback, calling, offer, booked (with draft, declined and no-offers branches). Brokers can never be called without a readback, and nothing can be booked except from an offer put to the owner; the unit tests check both.

## Limitations and next steps

- **Real phone calls** through an Indian telephony provider, for brokers not yet on Sauda, following TRAI's rules on automated calls.
- **A WhatsApp heads-up** in the owner's name before Sauda calls a broker.
- **Marathi speech output** (Marathi is understood today, and replies are in Hindi).
- **A pilot:** eight weeks with 20 small fleet owners in Nagpur's transport nagar.

## Notes

- All names, companies, truck numbers and prices in the demo are fictional and only illustrative.
- Chrome sends the audio to Google to recognise speech. In live mode, the text of hard sentences and broker lines is sent to Groq.

## License

[MIT](LICENSE)
