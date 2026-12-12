# Platform STEP 24 · Explainers: the page is the video

A lesson today is about eight minutes: a short concept, a few exercises and a 30-second "watch and
repeat" clip. That is not enough to learn from. This STEP adds long explanatory videos, 6 to 10
minutes, that the browser draws and animates in step with a recorded voice, so they are sharp at any
size, weigh kilobytes, translate without recording the picture again, and stop to ask questions.

It fills the `motion` block, which the schema has carried empty since STEP 8 (`scene`, `narration`,
`data`). English Unlimited is the first route to use it.

## 1. What the evidence asks of it

- **Segments the learner paces.** Narrated animation teaches better in learner-paced segments than
  as one continuous run (segmenting principle; a meta-analysis of 56 studies found small to medium effects
  on retention and transfer, doi:10.1007/s10648-018-9456-4). An explainer is chapters of one to three minutes, and
  the learner moves between them.
- **A question at the end of every chapter.** Low-stakes questions inside the video, answered at
  once, raised later quiz scores and participation in a ten-week course
  (doi:10.1007/s10758-024-09746-1). The player stops at the end
  of a chapter until it is answered.
- **Picture and voice at the same moment** (temporal contiguity), **only what the voice is
  explaining on screen** (coherence), **the essential thing marked** (signaling). Each reveal is tied
  to the word that introduces it, not to a guessed second.
- **Length is structure, not a cap.** Engagement falls off past about six minutes of one continuous
  video (Guo et al. 2014, edX); a ten-minute explainer is fine as four or five chapters.

## 2. The format

`motion` block, `scene: "explainer"`, `data` is an `Explainer` (core `motion/explainer.ts`, zod):

```ts
Explainer = { chapters: Chapter[] }                     // 1–8 chapters
Chapter   = { title: Localized, goal: Localized, beats: Beat[], check: Check }   // 2–14 beats
Beat      = { piece: Piece, say: Localized }            // what is on screen, and what the voice says
Check     = { prompt: Localized, options: Localized[], answer: number, why: Localized }
```

`say` is the narration of that beat in the learner's language with the English it teaches written
inside it. Markers `[1]`, `[2]`… inside `say` mark the word at which the piece reveals its next part:
`"Por la mañana dices [1]Good morning. De mediodía hasta que oscurece, [2]Good afternoon."` The
markers are removed before the text is spoken or shown as captions.

Pieces (one per beat, each a component designed once; artifact "Piezas de escena English Unlimited"):

| Piece | Fields | Reveals |
|---|---|---|
| `title` | heading, line | 1 |
| `phrase` | en, sound (pronunciation, the stressed part in `*…*`), meaning | words light as they are said; sound and meaning by marker |
| `timeline` | items: { en, note }[] (2–5) | one item per marker; a sun crosses the day |
| `compare` | a: { tag, en, note }, b: { tag, en, note } | a, then b |
| `dialogue` | lines: { who: "emma" \| "leo", en, meaning }[] (2–6) | one line per marker |
| `mistake` | wrong, context, right, why | wrong struck, then right, then why |
| `pattern` | rows: { left, middle, note }[] (2–6), short? | one row per marker, then short |
| `list` | items: { en, note }[] (2–6) | one per marker |

The validator refuses: a beat whose `say` has more markers than its piece has reveals; a beat with
more than 45 spoken words (one idea per moment); a chapter estimated over 3 minutes or under 30
seconds; a chapter without a check; a check whose answer is not one of its options; English in a
piece that `say` never pronounces (the picture would show what the voice does not explain).

## 3. Timing

Each chapter's narration (all its beats, joined) is recorded as one audio file per language with
ElevenLabs' `/with-timestamps`, which returns the start and end of every character. From that:

- each beat starts at its first character and ends where the next one starts;
- each marker's reveal happens at the start of the character after it;
- a `phrase` piece lights each of its words at the moment that word is said, found by locating
  `en` inside `say`.

Recordings are stored in the voice bucket under the hash of voice, model and text, with a `.json`
beside the `.mp3` holding the alignment. Without a recording (a draft, or a voice not yet made) the
player estimates times at 14 characters a second and shows captions, so a creator can preview.

## 4. The player

A lazy-loaded island in the lesson, the preview and the player; it ships no JavaScript to a page
without an explainer.

- Stage 16:9 (4:5 below 600 px), chapters list beside it (below on a phone), the active one marked.
- Play and pause, ±10 s, speed 0.75 / 1 / 1.25 / 1.5 (audio `playbackRate`, picture follows the
  audio clock), scrubbing, chapter jumps.
- Captions on by default, generated from the alignment; a full transcript below, by chapter.
- Keyboard: Space plays and pauses, ← → move 5 s, `[` `]` change chapter, `c` toggles captions.
- The check stops the chapter; a wrong answer shows `why` and lets the learner try again or replay
  the chapter; the next chapter starts on a right answer.
- Remembers chapter and second per learner and block (localStorage, best effort).
- Reduced motion: every piece shown in its final state per beat, no movement; captions and audio
  unchanged.
- Without JavaScript: the transcript and the checks as a list.

Budgets: the explainer island ≤ 12 KB gzip, fetched only on pages that have one; a page with none
weighs what it does today.

## 5. Authoring

- MCP: `add_blocks` already accepts `motion`; its format guide (`get_route_format`) documents
  `explainer` with one full example, so the assistant writes them.
- `pnpm voice:record <space>/<route>` records every explainer chapter with timestamps, skipping what
  is already recorded (same key handling as today: from the environment, never an argument).

## 6. The first one

English Unlimited, «Hello y goodbye»: an explainer of four chapters (saludar según la hora;
presentarte; despedirte; una conversación completa), about eight minutes, each with its check,
followed by the lesson's practice grown to 15–25 items. The owner tries it as a learner before the
rest of the route follows the same mould.

## PRs

1. Core: format, validator, timing (with fixtures and tests).
2. Web: the player island and the eight pieces, e2e (play, check, keyboard, reduced motion, no JS),
   visual baselines, budget entry.
3. Voice: `voice:record` records explainers with timestamps; the player uses the alignment.
4. Content: the first explainer, recorded and published.
