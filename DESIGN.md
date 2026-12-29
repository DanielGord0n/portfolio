# Design rules

## Idea

Get to the point, then impress. The first screen of every page says what it is, what Daniel built and how it turned out.
The home page opens with a wall of metal pins that forms the DG logo, Daniel's face and a shape for each project. Each main
project has its own page and its own scene that couldn't be swapped with another: TellTours is Toronto and the CN Tower built from map data,
Guidepoint is your own message with light running from its words to a team.

## Rules

- **Nobody scrolls through a scene to get information.** Scenes sit inside one screen and move when someone presses a
  button or drags. Scrolling only ever scrolls. Home is about three screens, a project page two to three and a half.
- Any project, the experience page and the resume are one click from the home page. Same menu everywhere, showing where you are.
- A picture must be nameable without reading the text next to it. No abstract shapes, no decoration for lists.
- Three colours: graphite, racing green, silver. Dark and light follow the system setting. One accent, amber, with one meaning (below).
- One family, Saira: condensed for headings, normal width for text.
- Each page loads only its own scene. The words and a still picture come first; the 3D replaces the still when it's ready.
  Phones get fewer buildings and pixels. When frames come late the scene draws fewer pixels, then falls back to the still.
- On phones nothing sits on top of the scene: picture, then controls, then words.
- Everything fits 1280 x 650 and up. Never show footage larger than its source.
- No fake dashboards, gauges, terminals, numbered labels, small capital labels, tag pills or rows of equal cards.
- AA contrast, visible focus, keyboard, reduced motion, readable without JavaScript.
- Math is one project among the others. Guidepoint examples are invented and say so.

## Copy

First person, plain, short, no em dashes. Say only what is true and checked:

- **Base sequences:** `base-sequence-search`. The first *known* at their lengths, never the largest known. Say
  submitted, not published, until the paper is accepted.
- **Recivity:** always "helped build", in the short list.
- **TellTours:** the checked list in the `telltours-web` design notes. No CarPlay or
  Android Auto claim.
- **Jobs:** LinkedIn. Daniel graduates in April 2027.
- Avoid: "the hard part is", a colon that sets up a reveal, "not X but Y", lists of three for rhythm, slogans as headings.

## Amber

Amber (`--lamp`, `--live` for text) means something is live, or that you can play with it: the story button, sliders, the message box,
the answer the model picked, a word being spoken, the wall where you press it. Nothing else is amber. Links and the current page stay green.

## One scene per project

Each project page opens on its own scene, and no two share a layout: a city behind the words, a sentence with light running to a team,
a face in the middle that answers, a server room with controls down the side, a full-width sheet over rows of signs. You can use every one,
none of them needs scrolling, and the first screen always says what the project is and what I did. Made-up or simplified parts say so on the page.
