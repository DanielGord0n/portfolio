# Design rules

## Home and Guidepoint since January 2027

These two pages follow the rules in this section. Everything after it describes the other pages until Daniel picks one look for all.

- **Real material first:** Daniel's photo, the app's recording and film, a photo of Toronto, the sequences and search times as they are. No drawn scenes, no made-up companies.
- Black or white page following the system, one typeface (Schibsted Grotesk), no accent colour. Red only for a wrong answer in the test.
- Large media runs to the edges. Words stay short and start on the same two columns.
- Guidepoint says what the company does in its own public terms. Daniel's tools are internal and aren't described. The example is a small open model on research questions the page labels as made up, with every test result shown.

## Idea

**Every project on this site is something you can use, not a picture of it.** You give the sorting model your own message, draw the traffic
that broke the servers, slide the sequences to check the claim and walk around Toronto. The home page opens on Daniel's face in metal pins, and questions are answered in words and a voice beside it. No 3D face is shown until there is one Daniel likes; `site/js/face.js` turns one on, and the pins then sink to show it (Daniel’s choice of opening, 2026-12-30).

Get to the point, then impress. The first screen of every page says what it is, what Daniel built and how it turned out.

## Rules

- **Nobody scrolls through a scene to get information.** Scenes sit inside one screen and move when someone presses a
  button or drags. Scrolling only ever scrolls. Home is about three screens, a project page two to three and a half.
- Any project, the experience page and the resume are one click from the home page. Same menu everywhere, showing where you are.
- A picture must be nameable without reading the text next to it. No abstract shapes, no decoration for lists.
- Racing green and silver, dark and light by system setting. Each project page takes one flat colour of its own from the same family
  (`:root[data-page=...]` in `site.css`), and its scene on the home page is that same colour. One accent, amber, with one meaning (below).
- One family, Familjen Grotesk: very large and tight for names, normal for everything else. Hierarchy comes from size, never from colour.
- Each page loads only its own scene. The words and a still picture come first; the 3D replaces the still when it's ready.
  Phones get fewer buildings and pixels. When frames come late the scene draws fewer pixels, then falls back to the still.
- On phones nothing sits on top of the scene: what it is first, then the controls, then the picture they change.
- Phones get the live pin wall too, above the name. A still picture of it stands in until it draws, and stays if frames come late. Questions work with or without 3D.
- Everything fits 1280 x 650 and up. Never show footage larger than its source.
- No fake dashboards, gauges, terminals, numbered labels, small capital labels, tag pills or rows of equal cards.
- Nothing moves by itself for more than five seconds without a pause button. Anything you drag can also be done with a slider, button or keys.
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
the answer the model picked, a word being spoken, the wall where you press it, and the contact band that ends every page. Nothing else is amber. Links and the current page stay in the text colour.

## One scene per project

No two pages share a layout: Toronto behind the words; Daniel’s photo behind a counter, answering; a chart with the queue hanging
under it; four rows of signs across the full width. Made-up or simplified parts say so on the page.

## The home page

Every project is one big scene at its own size, and no two share a composition. The name is part of the picture where it can be: TellTours stands in the sky behind the CN Tower, and MCG is a wall of raw file code that the words come out of. No 3D head is on the home page. Words stay to two sentences and one link that says what you'll do there. Show the real thing (the app's own recording, the live demo), never a drawing of it. Nothing needs the scroll to be understood.

## No graphics card

All three 3D scenes get their context from `site/js/gl.js`. It returns null when the browser draws WebGL in software, and the page then keeps its still pictures (voice, captions and the ask box still work). Without it, one frame of the home page took more than 30 seconds in a browser with no graphics card. Add `?gl` (or `?test`) to the address to draw the scenes anyway, for testing. When a TellTours camera in `STOPS` changes, remake `site/media/stop-*` with a new number.

## Full-width scenes

Each project page has one or two dark, full-width scenes under its first screen, in large type, and each fits one screen at 1280 by 650. You do something and the picture changes: break the loop and brush the files (WellnessLiving), find the made-up sentence in an example story I wrote (TellTours), take processors away or race the two search orders (math), read the file properly or follow one question through every step (MCG). Keep prose to two or three sentences beside them. Long detail goes in a `<details>` or after the scene. Experience draws each job as wide as it was long.
