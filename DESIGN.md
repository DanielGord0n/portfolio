# Design rules

## Idea

AI turns numbers into things people recognize. The opening shows that: a wall of metal pins where every pin is one
number from a height map. It forms the DG logo, then the shape of each project: the Colosseum for TellTours, one
option ahead of the others for Guidepoint, Daniel's own face for MCG, a cloud for WellnessLiving, the real BS(47,46)
sequences, a vault door. The face answers questions in the MCG section and the vault opens in the Recivity one.

## Rules

- Three colours: graphite, racing green, silver. Dark: silver shapes on green. Light: green shapes on silver. No other accents.
- One family, Saira: condensed for headings, normal width for text. The original used Saira Condensed.
- Ordinary navigation and scrolling. Who, what and where to click must be clear in two seconds, with no animation needed.
- The wall is the only movement in the opening. It runs through the projects once, with a pause button, then answers the
  pointer. The still image is complete alone, and takes over when WebGL is missing or slow.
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
- **TellTours and Recivity:** the checked lists in the `dgdevs-web` and `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** LinkedIn. Daniel graduates in April 2027. No family mentions anywhere, structured data included.
- Avoid: "the hard part is", a colon that sets up a reveal, "not X but Y", lists of three for rhythm, slogans as headings.
