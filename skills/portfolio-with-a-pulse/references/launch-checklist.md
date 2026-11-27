# Launch checklist

Run it for every language, every time something visible changes.

## Content

- [ ] Every fact matches the CV (titles, years, numbers, clients).
- [ ] Nothing the owner removed is left anywhere: grep both languages for the name.
- [ ] Generated language page rebuilt (`make-translation.py` passes, no source strings missing).
- [ ] Only product names remain in the main language on the translated page (scan text nodes for common words like "the", "and", "with").
- [ ] CV PDFs rebuilt from the CV source and copied in; each language links its own PDF first.

## Looks

- [ ] Desktop (1440 wide) and phone (375 wide), every language.
- [ ] Headline keeps its intended line count in every language.
- [ ] No sideways overflow: `document.documentElement.scrollWidth === innerWidth`.
- [ ] Grids have no lonely last card.
- [ ] Mascot never covers a button you need; its bubble hides after a few seconds and never while a form is open.
- [ ] Share images rendered, looked at, version tag bumped.

## Behaviour

- [ ] No console errors.
- [ ] Every link opens the right page (new tab for outside links).
- [ ] Message box: honeypot, too fast, empty, too many links, header injection, daily limit; then a real typed-and-clicked run against a fake mail sender.
- [ ] Analytics tag still present on every page.

## Ship

- [ ] Deploy only the files that are served (stage them in a temp folder; never upload tools or sources).
- [ ] Byte-compare each uploaded file with the live URL.
- [ ] Endpoint answers live without sending mail (`GET` → 405, empty → 400) and its source isn't exposed.
- [ ] The owner sends the first real message and confirms it arrived (and checks spam).
- [ ] Commit and push.
