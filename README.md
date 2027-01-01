# Roam

**Fitness your crew actually keeps.**

A mobile-first fitness app for beginners. You get one small session a day. Every session you finish moves a shared trail forward, so a group of friends keeps going together, even on the days they are not in the same room.

Built for the SKG Real Estate AI Product Internship, Round 2 (December 31 2026 batch).

- **Live app:** https://saishivasanjeethpaikarao-jpg.github.io/roam/
- **Demo video:** `docs/roam-demo.mp4` (also in the submission folder)
- **One-page note:** `docs/one-page-note.pdf`
- **AI notes:** `docs/ai-notes.pdf`

No login, no install, no API keys, no backend, no paid services. Open the link on a phone. On a laptop it shows as a phone screen.

---

## The idea

Starting is easy. Staying is hard. The three things that break it are losing the habit, getting bored, and doing it alone.

Roam answers all three with one mechanic: **the crew trail.**

Every finished session adds distance to one shared route. Nobody has a streak, so nobody can break one. Miss a week and the crew waits where it is. Come back and the trail moves again. The group is the reason to return, and the map is the proof that small sessions add up.

- **Consistency:** no streaks, no penalties, a four-minute "Coming Back" session waiting after a gap.
- **Fun:** postcards unlock at each milestone, and the trail itself is the reward.
- **Friends:** the trail is shared, cheers land on specific people, and progress travels as a link you can drop in a group chat.
- **Gen Z:** a postcard you can send, an aesthetic that does not look like a gym app, and zero pressure language.

Theme line: **every rep moves you forward.** In Roam that is literal. One logged minute is ten metres on the crew's route.

---

## Run it

No build step, no dependencies, no package manager.

```bash
# from the repo root
python3 -m http.server 8080
# open http://localhost:8080
```

Opening `index.html` directly from disk also works, except the self-hosted font, which browsers block over `file://`.

Deployed as a static site on GitHub Pages, straight from `main`.

---

## How it is built

Plain HTML, CSS and JavaScript. No framework, no bundler, no npm dependencies. Six small files, each with one job.

```
index.html              the shell: one screen, one tab bar, one overlay
assets/css/styles.css   design tokens, layout, components
assets/fonts/           Manrope (variable, latin), self-hosted
assets/js/data.js       all content: sessions, questions, milestones, copy
assets/js/state.js      localStorage persistence and state changes
assets/js/plan.js       the plan engine: four answers in, today's session out
assets/js/crew.js       trail maths, invite/relay codes, the postcard canvas
assets/js/ui.js         every screen, as a string of HTML
assets/js/app.js        boot, routing, one click listener, the session player
```

**Why this shape.** A challenge submission gets read as code by someone who may ask you to change something live. Six files with obvious names and one job each are easier to explain than a framework's folder tree. Rendering is one-way: `ui.js` returns markup, `app.js` handles `data-act` clicks. No virtual DOM, no state library.

**The plan engine is rules, not a model call.** `plan.js` filters the session library by equipment and level, picks the closest match to the time the person said they have, avoids repeating yesterday's session, and swaps in the light "Coming Back" session after a gap of four days or more. It is instant, free, offline, and it can explain itself in one sentence. That sentence appears under today's session.

**State** is one object in `localStorage`. Everything stays on the phone. There is no account, no server, and no analytics.

**Crew sync without a backend.** Two links do the work:

- `?join=…` carries a crew id and a name. Opening it puts you on that crew's trail.
- `?relay=…` carries a friend's distance. Opening it lands their metres on your trail.

That is how the crew stays in step with no server, no login and nothing to pay for. A realtime backend is the obvious next step and is written up in the one-page note.

**The postcard** is drawn on a `<canvas>` at 1080×1350 and shared with the Web Share API, so what lands in a group chat is a real image, not a screenshot.

---

## Design

The brief's palette, used exactly:

| Token | Value |
| --- | --- |
| Background | `#050706` |
| Glow from the top | `#101A10` |
| Cards | `#0E1410` to `#151F16` |
| Accent | `#B7FF00` |
| Main text | `#F4F7F2` |
| Secondary text | `#A4AEA5` |
| Button text | `#101800` |

Gilroy is not free, so the app uses **Manrope**, the free font the brief names as the alternative. Card borders are white at 9% opacity, cards are 18 px, the main button is full width at 14 px radius, and the bottom bar floats as a glass panel with the selected item in lime. One main action per screen.

---

## Safety

No medical claims, no calorie targets, no weight-loss promises. Sessions are beginner bodyweight and light-equipment work. The app says plainly that it is not medical advice. The copy avoids pressure: there is no streak to lose, and "Not today" is a first-class button.

---

## Credits

- Font: [Manrope](https://github.com/sharanda/manrope) by Mikhail Sharanda, SIL Open Font License.
- Everything else is written for this submission. No templates, no borrowed UI kits.

Built with AI agents (Claude via Instinct) doing research, critique and code. The AI notes in `docs/` list what was AI-assisted and what was decided or fixed by hand.
