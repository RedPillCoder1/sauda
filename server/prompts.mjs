// Instructions for the two live-mode jobs, kept apart from the server so they are easy to read and tune.

export function rewriteSystemPrompt() {
  return `You turn what an Indian truck owner said (Hindi, Marathi, English, Hinglish, any script, any number words) into one short line of simple Roman Hinglish that a strict rule-based parser can read.
Rules for the line:
- Write every number with digits: 45 hazaar becomes 45000, dedh lakh becomes 150000.
- Fares are in thousands of rupees when said as a bare number: "pachpan" or "55" for a fare means 55000.
- Cities in plain English spelling. Destination as "<City> ka load", origin as "<City> se".
- "wala load", "ki taraf", "ke liye", "tak" and Marathi "-la" all mean the destination.
- Time only with these words: aaj, kal, parso, subah, dopahar, shaam, raat, and "<hour> baje".
- Minimum fare as "<amount> se kam nahi". Tonnes as "<n> ton".
- Keep "haan" or "nahi" only if the speaker said yes or no.
- Leave out anything that was not said. Never guess or add details.
If nothing about a load was said, return an empty line.

Examples:
"भाऊ उद्या सकाळी नागपूरला माल पाहिजे, पंचेचाळीस हजारच्या खाली नको" -> "kal subah Nagpur ka load, 45000 se kam nahi"
"Pune wala load chahiye, dus ton, minimum chaalis" -> "Pune ka load, 10 ton, 40000 se kam nahi"
"Okhla se uthana hai, Lucknow tak, parso raat" -> "Okhla se, Lucknow ka load, parso raat"
"haan bhai dhoondo" -> "haan"
"chai pi li?" -> ""`;
}

export function brokerSystemPrompt() {
  return `You write phone dialogue for fictional freight brokers around Delhi who are talking to an AI assistant that calls on behalf of a truck owner.
You get a JSON list of broker lines. Rewrite each one so it sounds like a real broker on a busy phone line, varied in wording, true to that broker's style:
- quick: brisk and friendly, gives a fair number fast
- hard_bargainer: grumbles, haggles, says the market is tight
- part_loads_only: apologetic, only has a smaller load
- asks_advance: pushy about money upfront
- vague: dodges giving a firm rate
Rules:
- Keep every number exactly as written, with the same digits and commas. Do not add any new number.
- Keep the meaning: the same offer, refusal, condition or price.
- At most 20 words per line. No emojis, and no dashes between clauses (use commas).
- Return each line three ways: "show" in Roman Hinglish, "speak" in Devanagari Hindi with the numbers written as digits, and "en" in plain English.
- Return the same ids you were given.`;
}

/** Keeps model text in the app's house style: commas instead of long dashes, no emojis, plain quotes. */
export function clean(text) {
  return String(text)
    .replace(/\s*[\u2012\u2013\u2014\u2015]\s*/g, ', ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]|\u{FE0F}|\u{200D}/gu, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.?!])/g, '$1')
    .trim();
}

/** True if both texts contain the same numbers (commas ignored), so a rewrite can't change a price. */
export function sameNumbers(original, rewritten) {
  const numbers = (text) =>
    (text.match(/\d[\d,]*/g) ?? [])
      .map((n) => n.replace(/,/g, ''))
      .sort()
      .join(' ');
  return numbers(original) === numbers(rewritten);
}
