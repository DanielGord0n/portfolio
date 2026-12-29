# Design rules

## Idea

You ride a snowboard down a mountain through Daniel's work. Daniel snowboards; the rider wears what Daniel wears in the
photo at the bottom of the page. Scrolling is riding. At each stop, the object on the slope is a working demo of what
that job or product does, so the page shows the work instead of describing it.

The first thing people read is the name and "AI engineer". No single project gets to dominate. The math record is one
stop, and its detail lives on `/base-sequences`.

## The scene

`src/run.js` builds everything in code with three.js: no downloaded models or textures. `src/demos.js` holds what the
visitor can change (`state`) and the stops. The name is real text standing *behind* the transparent canvas, which is why
the peaks and the rider pass in front of it. Nothing is drawn while nothing moves.

| Stop | What the visitor does |
| --- | --- |
| Guidepoint | Moves two sliders; an expected-cost rule turns the signpost. Invented for this page: the real tools are internal, so never make it look like them |
| TellTours | Hears a real sample story from telltours.com, or watches the launch film |
| Recivity | Checks in, or lets 21 days run out and the safe opens |
| DGDevs | Rides under the arch; button to dgdevs.com |
| Talking avatars | Types a line and the snowman lip-syncs it |
| A math record | Slides the real BS(47,46); totals are worked out in the browser |

## Look

- Midday alpine colour: cobalt sky, white snow, race red, race blue, safety orange. Never beige, never near-black.
- Big Shoulders Display, heavy capitals, for names and headings. Familjen Grotesk for everything else.
- Text sits straight on the snow. Buttons are piste arrows. No cards, badges, tag lists, icons, rounded boxes or
  scroll fade-ins.
- Without WebGL the same page works as plain text with the same controls. Under reduced motion the ride jumps between
  positions and loops stop.

## Copy

First person, plain, short, no em dashes. Say only what is true and checked:

- **Base sequences:** `base-sequence-search`. The first *known* at their lengths, never the largest known. Say
  submitted, not published, until the paper is accepted.
- **TellTours and Recivity:** the checked lists in the `dgdevs-web` and `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** LinkedIn. Daniel graduates in April 2027.
- Avoid: "the hard part is", a colon that sets up a reveal, "not X but Y", lists of three for rhythm, slogans as headings.
