# Design rules

## Idea

Open with the one thing nobody else's site can have: a base sequence Daniel's program found first, which the visitor
can test. Everything after it is quiet: real product footage, plain sentences, generous space.

## The figure

`js/scene.js` draws one block per sign in plain WebGL 2: large cube for plus, small for minus, each row with its
sliding copy in front. It is the data, not an illustration of it, which is why it beats a generated model. Keep it that
way. `js/flat.js` is the same figure in SVG for browsers without WebGL. Nothing is drawn while nothing moves.

## Rules

- **Colour is information.** Blue means two signs match, orange means they differ. Neither is used for links, buttons
  or decoration. The rest is a cool grey ground and a blue-black ink, in light and dark (follows the system).
- **Type.** Radio Canada Big for headings and numbers, Radio Canada for text. Monospace only for sequences and code on the write-up. No small capital labels,
  no single highlighted word in a heading.
- **No cards, badges, tag lists, skill grids, section numbers, icons or fade-ins on scroll.** Space separates things.
- **Motion answers the visitor.** The one exception is the figure rising and sliding nine places on arrival. Off under reduced motion.
- **Real material only.** Unedited app recording, the Recivity launch film, Daniel's own photo.

- **No two neighbouring sections share a layout.** No fake phone frame round the app recording, no rounded corners on
  photos and film.
- **Headings name the thing.** "TellTours", "How the search works", "Contact". No slogans.

## Copy

First person, plain, sentence case, no em dashes. Say what a thing does before how it is built. No claim without a source:

- **Base sequences:** `base-sequence-search` (README, docs/PROVENANCE.md, docs/ALGORITHM.md). They are the *first known* at
  their lengths, not the largest known: base sequences exist at some much greater lengths. Say submitted, not published,
  until the paper is accepted.
- **TellTours and Recivity:** the checked lists in the `dgdevs-web` and `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** the resume. Leave out employers' internal costs and security details.

Phrases to take out when they creep in: "The hard part is…", a colon that sets up a reveal, "not X but Y", lists of
three for rhythm, "from X to Y", short sentences for drama, and a closing line that sums up what was just said.
