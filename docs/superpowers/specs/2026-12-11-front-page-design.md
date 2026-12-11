# Front page in a cinematic studio style: design

Date: 2026-12-11 · Status: waiting for the owner's approval

## Why

The owner wants ShikoAi's front page to feel as big, cinematic and polished as the Higgsfield AI video page (https://higgsfield.ai/ai-video). We take that page's **kind of layout**: a full-width video hero with a huge headline and the prompt bar, then "how it works", feature sections with real footage, examples, questions, footer. We don't take its features (model choice, photo to video, editing footage, credits, plans), name, wording, colours or pictures.

## Goals

- First screen: full-width moving hero made of ShikoAi's own videos, a huge uppercase headline, and the prompt bar right there. Someone can type and send without scrolling.
- Below it, a page that explains and proves what ShikoAi really does, with real ShikoAi footage.
- It stays in ShikoAi's identity: deep navy, the blue-violet accent and logo, red only for problems.
- Phone first, then desktop. Shqip and English for every new text.

## Non-goals and anti-goals

- No feature that doesn't exist: no model picker, no aspect ratio choice, no uploads, no prices, plans or credits, no sign-up.
- No made-up numbers ("10,000 creators", ratings, testimonials) and no other brands' logos.
- No lime green, no copied wording or images from Higgsfield.
- The waiting screen, the result screen and the Your videos rail stay as they are.

## Approach (picked: A)

- **A. One page, and the hero is where you create.** Picked: no sign-up means nothing should stand between the visitor and the prompt.
- B. A sales page at `/` and the app at `/create`. Closer to the reference, but it adds a click and there's nothing to sell.

## The page, top to bottom

1. **Header** (transparent over the hero, turns into a blurred dark bar on scroll): the logo on phones, the SQ/EN switch, and a "Make a video" button that scrolls to the prompt bar and focuses it.
2. **Hero** (about 88% of the screen height):
   - Background: the three real showcase montages (`public/showcase/*-preview.mp4`, 9:16) side by side, which together fill a wide screen. Phones show one. Muted, looping, darkened with a navy gradient so the text reads. Reduced motion → their posters, no playback.
   - A small label ("Free · no sign-up"), the headline in heavy uppercase: EN "FROM ONE IDEA / TO A FINISHED VIDEO", SQ "NGA NJË IDE / TE NJË VIDEO E GATSHME", and one line under it.
   - **Prompt bar**: one glass panel with the text box, the Length chip (the existing menu), two fixed chips that state what every video gets ("9:16 · 1080p", "Voice · music · captions": shown, not settings) and the send button.
   - Three idea chips under it (history, what-if, science) that fill the box, as the idea cards do today.
3. **How it works**: three numbered steps: write your idea · ShikoAi finds the facts, writes, voices and builds the 3D scenes, then checks every shot · download and post with the ready caption.
4. **What you get**: four rows, picture and text alternating sides (stacked on phones):
   - Real facts or clear fiction: researched with sources (in the caption, never on the video); claims without a source become "legend".
   - A voice with captions that follow each word.
   - 3D scenes built for each video.
   - Music and effects made for it, mixed to social-media loudness.
   Each row's picture is real ShikoAi output: a montage, a poster, a scene still, or the real caption text of a made video.
5. **Made with ShikoAi**: the existing showcase (three videos, the player dialog, "Make one like this").
6. **Questions**: short answers only about things that are true today: is it free (yes, on a shared free daily limit), do I need an account (no), how long is a video (up to 30 s) and how long it takes to make (a few minutes), which languages (the site in Shqip and English; videos in English), where my videos are (Your videos, in this browser).
7. **Footer**: as now.

## Behaviour

- Pressing send works as now: the page switches to the waiting screen, then the result. "New video" or "Make another video" brings the whole front page back.
- Background videos load lazily, play only while on screen, and never block typing.

## Left to the builder

Exact sizes, spacing and the type scale; which clip goes in which feature row; the split into components (files under 200 lines, functions under 50); the copy within the rules above. Old components that the new page replaces (welcome, the big idea cards) are removed if nothing else uses them.
