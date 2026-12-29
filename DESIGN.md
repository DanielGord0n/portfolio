# Design rules

## Idea

AI turns numbers into things people recognize. The opening shows that: a wall of metal pins where every pin is one
number from a height map. It forms the DG logo, then the shape of each project: the Colosseum for TellTours, one
option ahead of the others for Guidepoint, Daniel's own face for MCG, a cloud for WellnessLiving, the real BS(47,46)
sequences. The same wall stays behind the whole page, and each section's example happens in its pins.

## Next version (draft.html)

The wall behind every section was too samey. In the next version it belongs to the opening only, and each project gets
its own scene that couldn't be swapped with another: TellTours is a walk through a 3D Rome built from map data,
Guidepoint is a pile of emails being sorted. A picture must be nameable without reading the text next to it. No abstract
shapes. When the draft is approved it replaces `index.html`, and the rules below about one wall behind the page go.

## Rules

- Three colours: graphite, racing green, silver. Dark: silver shapes on green. Light: green shapes on silver. No other accents.
- One family, Saira: condensed for headings, normal width for text. The original used Saira Condensed.
- Ordinary navigation and scrolling. Who, what and where to click must be clear in two seconds, with no animation needed.
- One wall, fixed behind the page: words on the left, its shape on the right. In the opening it keeps moving through the
  projects, Daniel's face included, with a pause button. It answers the pointer everywhere. Rows in the lists change it too.
- Without WebGL, or on a slow device, the same shapes are drawn as flat dots. Without JavaScript there is a still picture.
- Every section fits in one window, down to 1280 x 650. Sizes follow the window's height as well as its width.
- Never show footage larger than its source: the film at most 960 px wide, the phone at most 640 px tall.
- Each project says the problem, what Daniel built and the result, with a number only where one is checked.
- Projects lead with real footage or something to try, each composed around what it does. Older work goes in a compact list.
- No fake dashboards, gauges, terminals, numbered labels, small capital labels, tag pills or rows of equal cards.
- Dark and light follow the system setting. AA contrast, visible focus, keyboard, reduced motion.
- Math is one project among the others. Guidepoint examples are invented and say so.
- Each section has one working example (`site/js/demos.js`): it must show what was built, and read fine without JavaScript.

## Copy

First person, plain, short, no em dashes. Say only what is true and checked:

- **Base sequences:** `base-sequence-search`. The first *known* at their lengths, never the largest known. Say
  submitted, not published, until the paper is accepted.
- **Recivity:** always "helped build", in the short list.
- **TellTours:** the checked list in the `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** LinkedIn. Daniel graduates in April 2027.
- Avoid: "the hard part is", a colon that sets up a reveal, "not X but Y", lists of three for rhythm, slogans as headings.
