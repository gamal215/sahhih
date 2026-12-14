# sahhih · صحّح

![صَحِّح — تصحيح إملائي عربي بقواعده في المتصفح](assets/screenshot.png)


A rule-based Arabic spelling corrector that runs entirely in the browser. Every correction carries the rule that produced it and a one-line reason in Arabic, including the vowel-strength comparison behind every hamza.

No backend, no model, no network. 52.5 KB minified, 9.3 KB gzipped.

```js
import { check, fix } from './dist/sahhih.mjs';

fix('ذهبت الى المدرسه , وقال انه قرأة الدرس?').text;
// ذهبت إلى المدرسة، وقال انه قرأت الدرس؟

check('مساله').issues[0];
// {
//   original: 'مساله', suggestion: 'مسألة', rule: 'كتابة الهمزة',
//   reason: 'الهمزة مفتوحة وقبلها السكون؛ الفتحة أقوى من السكون، فتُكتب على ألف',
//   confidence: 0.9, review: false
// }
```

## Why this one

Arabic spell checkers are either large neural models behind an API, or dictionaries that fix a word without telling you why. A teacher correcting a student's homework needs the second half: the rule, so the mistake is not repeated. This tool prints the rule and the reason for every change, in Arabic, offline, on a phone.

## What it corrects

| Rule | What it does | Example |
| --- | --- | --- |
| همزة متوسطة | picks the seat by comparing the hamza's vowel with the vowel before it | مساله ← مسألة |
| همزة متطرفة | picks the seat by the vowel before it, or writes it on the line after a sakin letter | هدوئ ← هدوء |
| همزة قطع | restores أ / إ in words written with a bare alif | انشاء ← إنشاء |
| همزة الوصل | writes a plain alif in form VIII verbs and their masdar | إجتماع ← اجتماع |
| تاء مربوطة | final ta in feminine nouns, and ta in past-tense verbs | المدرسه ← المدرسة · ذهبة ← ذهبت |
| ألف ممدودة | madda written as a bare alif | الان ← الآن |
| اسم الجلالة | الله with one lam | واللة ← والله |
| واو الجماعة | the separating alif after واو الجماعة | كتبو ← كتبوا |
| ياء final | في / هي / التي written with alif maqsura | فى ← في |
| ألف لينة | alif maqsura, and the alif dropped in هذا / هذه | مستشفا ← مستشفى |
| الضاد والظاء | the two letters that get swapped most | ظابط ← ضابط |
| عبارات | common phrases written joined | إنشاء الله ← إن شاء الله |
| ترقيم | Arabic comma, semicolon, question mark, spacing | نعم , لكن ← نعم، لكن |

The full rulebook, with the reason and examples for every rule, is generated from the code itself: `rulebook()`. The demo page renders it under "دليل القواعد".

## Numbers

Measured on 2026-12-01, on this exact build.

- **56 unit tests, 56 pass.** Every word named in the requirements, its reason text, the seat arithmetic, every rule in the rulebook, and every new rule family.
- **343 dictionary entries, 343 correct.** Every wrong form in the dictionary produces its right form, and every right form passes the checker untouched.
- **Fresh error list: 18 of 51 corrected (35%), 0 wrong changes.** The 51 pairs were written *after* the first version of the dictionary. Two of the 18 (ذالك، إنشالله) are classic errors that entered the dictionary during the v0.2 expansion; excluding them keeps the strictly-unseen number at 16/51 (31%). The misses are almost all ه/ة nouns the dictionary does not know (طاوله، ملعقه، حقيبه).
- **Wikipedia, 55,625 words (9 articles, raw wikitext cleaned by script): 29 changes, 0.52 per 1,000 words.** I read all 29 by hand; every one was a real error or a real spacing fault (الإجتماعية ← الاجتماعية, إزدياد ← ازدياد, ارادة ← إرادة, السيئ ← السيء, للافراد ← للأفراد, "الهجري ." ← "الهجري."). Separately, 16 words were flagged for review and none was applied; all 16 were valid possessive forms (وصفه، طريقه، بدوره، وسماعه).
- **Wikipedia clean extracts, 3,029 words (16 articles): 2 changes, both correct.**

Reproduce with `npm test`, `npm run measure`, and `node test/fp.mjs <corpus.json>`.

## Honest limits

- **Coverage is the dictionary.** A misspelling not in the dictionary and not caught by a pattern is missed, not guessed. 31% on a fresh list is what that means in practice.
- **ه / ة is ambiguous in Arabic, not just here.** «طريقه» can be «طريقة» (a way) or «طريقه» (his way). When the word carries «ال» the ambiguity disappears, because «ال» and a possessive ه cannot meet, so «المدرسه» is corrected outright. Without «ال» the tool flags the word as `review: true` and `fix()` leaves it alone unless you pass `{ review: true }`. A human decides.
- **No context.** It reads words, not sentences: it cannot tell «أن» from «إن», or fix a wrong word that is spelled correctly.
- **Not a full lexicon.** It knows 343 frequent errors plus the patterns above; a general-purpose dictionary (thousands of words) is the obvious next step and is not here yet.
- **Punctuation fixes are mechanical.** «23،974» is treated as a number, not a comma, but other numeric formats are not guarded.

## Use

There is no npm package. Use the files in `dist/` straight from this repo.

ES module (bundlers, Node 18+), with `dist/sahhih.mjs` next to your file:

```js
import { check, fix, rules, rulebook } from './dist/sahhih.mjs';
```

Plain script tag (the demo does this):

```html
<script src="dist/sahhih.js"></script>
<script>
  sahhih.fix('الطالب الى المدرسه').text; // الطالب إلى المدرسة
</script>
```

### API

- `check(text, { only, minConfidence })` → `{ text, issues, clean, words, fixes, review }`
  - issue: `{ start, end, original, suggestion, rule, ruleId, reason, confidence, review }`
  - `only`: array of rule ids (`hamza`, `lex`, `wasl`, `verb`, `phrase`, `space`, `punct`)
- `fix(text, { review })` → `{ text, applied, review }` — applies every issue except the `review` ones unless `review: true`
- `rules()` → `[{ id, name, confidence }]`
- `rulebook()` → every rule with its Arabic explanation and examples
- `hamzaSeat(own, prev, final)`, `hamzaReason(own, prev, { final, long })` — the hamza engine on its own

### On a phone

Checking a long text on every keystroke is wasted work. Debounce, and move the check off the main thread when the text is long:

```js
let t;
input.addEventListener('input', () => {
  clearTimeout(t);
  t = setTimeout(() => { const r = sahhih.check(input.value); render(r); }, 150);
});
```

The module has no DOM dependency, so it runs unchanged inside a Web Worker; post the text in and the `issues` array back.

## Test data

`test/errors.mjs` holds the 51-pair measurement list, written after the dictionary and deliberately never merged into it. `test/fp.mjs` runs the checker over a JSON file of `{ title: text }` articles and prints every change with 25 characters of context on each side, so each one can be judged by a human rather than counted by a script.

The Wikipedia text was used for measurement only and is not shipped.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`. Copyright 2026 جمال أيمن (Gamal Ayman).
