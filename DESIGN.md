# Design rules

## Idea

Daniel builds AI that picks an option and says how sure it is, so the site does that. Visitors type what they need. A
small model in the browser scores Daniel's work, and each project's row is as tall as the model is sure. In the type,
size and width always carry a value: certainty in the opening, distance in TellTours. Never use them as decoration.

## Rules

- Every project gets its own composition, taken from what it does, and something real to try. No shared section template.
- The model is real (`tools/train.py`, `src/model.js`). Below 40% it says it isn't sure and offers Daniel's email. Never
  fake its numbers.
- The DG logo is in 3D in the opening and its disc turns when the model decides. To be replaced by a Tripo model.
- Any other 3D comes from Tripo, not from shapes built in code.
- One family, Mona Sans, from expanded (small) to condensed (large). Rows have flat colours or real product images.
- Dark and light follow the system setting. Check both. TellTours is night in dark and day in light.
- No cards, pills, badges, tag lists, small capital labels, gradients as decoration or fade-ins on scroll.
- Math is one project among the others. Guidepoint examples are invented and say so.

## Copy

First person, plain, short, no em dashes. Say only what is true and checked:

- **Base sequences:** `base-sequence-search`. The first *known* at their lengths, never the largest known. Say
  submitted, not published, until the paper is accepted.
- **TellTours and Recivity:** the checked lists in the `dgdevs-web` and `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** LinkedIn. Daniel graduates in April 2027.
- Avoid: "the hard part is", a colon that sets up a reveal, "not X but Y", lists of three for rhythm, slogans as headings.
