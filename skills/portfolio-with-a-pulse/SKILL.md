---
name: portfolio-with-a-pulse
description: Build a personal portfolio site that gets you hired and still feels like you, from a CV and a pile of projects to a live page in two languages, with case studies, share images and a mascot that takes messages. Use when someone asks for a portfolio, personal site, about page, CV or resume site, "make my site work for job hunting", a career page, a second-language version, link-preview images or a contact form for a static site.
---

# A portfolio with a pulse

A portfolio for job hunting has two readers: a recruiter who decides in ten seconds, and a hiring manager who reads every word. Write for both. Be exact about facts, generous with personality, and never let the page lie.

## 1. Position first, design second

1. **Read everything before writing anything.** The CV (every version), every project folder's README and live site, store pages. Make a list of what is true: titles, years, numbers, platforms, clients.
2. **Facts come from the CV only.** Select, reorder and reword; never invent. If the page and the CV disagree, one of them is wrong. Fix it in both.
3. **Name the roles people search for.** "Design Engineer", "Creative Technologist", "Product Designer". Show 3–5 as chips in the hero. Drop titles the person has outgrown ("designer and art director" can be old talk); past job titles stay in the timeline, because they are history.
4. **Group the work into 3–4 disciplines**, each with proof (named projects). Say plainly that tools are tools: "AI is a tool I use a lot, not the job description."
5. **Ask before publishing anything sensitive**: an employer's product screens, a public "open to work" line while employed, client work under NDA. When the owner says something feels misplaced, remove it everywhere (case, stats, chips, timeline wording), not just the obvious card.

See `references/positioning.md` for the question list, the hero formula and the case-study template.

## 2. The page, top to bottom

1. **Hero:** name, a headline in the owner's own voice, a short first-person paragraph, role chips, three actions (see the work · download CV · email). The owner's truest sentence beats a slogan: "I design and build, at the same time."
2. **Selected work:** case studies, not thumbnails. Each has a kicker (type · year), what it is in one sentence, 2–4 bullets of what *they* did, the stack in mono, and a link. Lead with the most alive project; show live data if it has any (a counter, a countdown).
3. **What I do:** one bright full-width band with the disciplines as cards.
4. **Experience:** a timeline from the CV, plus a small facts panel (based, languages, education).
5. **Also shipped:** everything else as small tiles. Breadth is proof too.
6. **Contact:** email, LinkedIn, a message box, and the CV as PDFs: one per job track, each in every language.

Keep even card counts in grids (or let an odd last card span the row), and nothing important behind the mascot.

## 3. Personality is a feature

- **Bright and warm:** gradients, a strong display face, one loud colour band. Body text large (hero intro ~19–27px, section intros ~18–23px): people read portfolios on phones.
- **Pick the headline font by looking, not by name.** Render the real headline in 4–5 candidates side by side, in every language, on the real background, and let the owner choose. Wide faces (Syne, Unbounded) need smaller sizes; check that every language still fits on the same number of lines, on desktop and phone.
- **A mascot with jokes** (optional, but people remember it): one line per section as you scroll, a new joke on click, quiet after a few seconds, closable, and a small head in the nav that brings it back. Jokes stay true to the facts. `examples/mascot.js`.

## 4. Two languages from one source

Write the main language by hand; generate the other from it with a string table that **fails loudly** when a source string changes (`examples/make-translation.py`). Translate, don't transliterate: match the wording of the CV in that language. Add `hreflang` links, a language switch in the nav, and size headlines per language (Swedish and German run long).

## 5. Share images

Every page gets its own 1200×630 link preview with the real headline, rendered from an HTML file with headless Chrome (`examples/og-image.html`, `examples/render-og.sh`). Put a version tag on the image URL (`og.png?v=3`) whenever it changes, or LinkedIn and Slack keep the old one. Look at the render: speech bubbles and chips must not cover text.

## 6. A message box without a third party

If the host runs PHP, a 60-line endpoint mails messages to the owner (`examples/message-endpoint.php`):

- Guards: a hidden field bots fill, a minimum time on the page, a cap on links, a daily limit per visitor (salted, hashed IP for that day only) and in total.
- Visitor input never reaches a mail header except a validated `Reply-To`. Test the newline trick (`"Eve <a@b.c>\nBcc: x@y.z"`).
- If `mail()` fails, keep the message outside the web root and tell the visitor to email directly. Never claim success you didn't get.
- Test locally with `php -S` and a fake `sendmail_path` that writes to a file, so no real mail leaves. The owner sends the first live message themselves.

## 7. Prove it before it ships

Run `references/launch-checklist.md`: desktop and phone in every language, headline line counts, console errors, sideways overflow, the mascot's timers, the form end to end, then deploy only the served files and byte-compare every one against the live site.

## Rules

- Never invent experience. Never show what the owner hasn't approved.
- One source of truth per fact (the CV), per page (the main language) and per image (its HTML file).
- Real screenshots and live links, never mock-ups.
- The owner's voice, the owner's jokes, the owner's taste. Show options, then build the one they pick.
