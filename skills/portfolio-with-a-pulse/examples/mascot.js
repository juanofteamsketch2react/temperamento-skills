/* A mascot for a portfolio: says one line per section as you scroll, a new joke on click,
   goes quiet after a few seconds, can be closed, comes back from a head in the nav,
   and takes messages for the owner (POST to examples/message-endpoint.php).

   <script src="mascot.js" defer></script> and call:
     mascot({ img: 'assets/mascot.png', name: 'Capy', endpoint: '/api/message.php',
              head: document.querySelector('nav .right'),       // where the nav head goes (optional)
              sections: { top: 'Hi! …', work: '…', contact: '…' },   // element id → line
              jokes: ['…', '…'], back: ['I\'m back!'],
              strings: { ask: '✉ Leave a message', prompt: 'What should I tell them?', … } });
   Styles at the bottom of this file. No dependencies. */
function mascot(o) {
  const S = Object.assign({
    says: 'Capy says', ask: '✉ Leave a message', prompt: 'Sure! What should I tell them?',
    message: 'Your message…', from: 'Your name and email, so they can reply', send: 'Send', cancel: 'Never mind',
    sending: 'Carrying it over…', ok: 'Got it! It\'s on their desk now.', okNoReply: 'Got it! (No email, so no reply, but it will be read.)',
    cancelled: 'Okay. I\'ll pretend this never happened.', empty: 'I can\'t deliver an empty message. I tried.',
    fast: 'Whoa, fast typer! Wait a second and send again.', links: 'Fewer links, please.',
    plenty: 'That\'s plenty for today.', full: 'My paws are full today. Email instead.', fail: 'Something went wrong. Email directly instead.',
    close: 'Send away', bringBack: 'Bring back', poke: 'Poke',
  }, o.strings || {});
  const KEY = 'mascot-gone';
  const el = document.createElement('aside');
  el.className = 'mascot'; el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<button class="m-btn" type="button" aria-label="${S.poke} ${o.name}"><img src="${o.img}" alt="${o.name}"></button>
    <div class="m-say"><b>${S.says}</b><span class="m-text"></span>
      ${o.endpoint ? `<button class="m-ask" type="button">${S.ask}</button>
      <form class="m-form" hidden>
        <textarea name="message" rows="3" maxlength="2000" required placeholder="${S.message}" aria-label="${S.message}"></textarea>
        <input name="from" maxlength="120" autocomplete="email" placeholder="${S.from}" aria-label="${S.from}">
        <input class="m-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="m-row"><button class="m-send" type="submit">${S.send}</button><button class="m-cancel" type="button">${S.cancel}</button></div>
      </form>` : ''}
      <button class="m-x" type="button" aria-label="${S.close}">×</button></div>`;
  document.body.append(el);
  const say = el.querySelector('.m-say'), text = el.querySelector('.m-text');
  let current = '', jokeAt = 0, swapT, hush, writing = false, loaded = Date.now(), gone = false;
  try { gone = !!sessionStorage.getItem(KEY); } catch {}

  // the head in the nav: brings the mascot back, or pokes it
  let head = null;
  if (o.head) {
    head = Object.assign(document.createElement('button'), { type: 'button', className: 'm-head' });
    head.style.backgroundImage = `url("${o.img}")`;
    o.head.append(head);
  }
  const label = () => { if (!head) return; const l = `${gone ? S.bringBack : S.poke} ${o.name}`; head.title = l; head.setAttribute('aria-label', l); head.classList.toggle('away', gone); };

  // ONE hide timer, and never while someone is writing (two timers = a bubble that closes mid-message)
  const hushLater = (ms) => { clearTimeout(hush); hush = setTimeout(() => { if (!writing) el.classList.add('quiet'); }, ms); };
  function set(line, force) {
    if (line === current || (writing && !force)) return;
    current = line; say.classList.add('swap'); clearTimeout(swapT);
    swapT = setTimeout(() => {
      text.textContent = line; say.classList.remove('swap'); el.classList.remove('quiet');
      if (writing) clearTimeout(hush); else hushLater(7000);
    }, 220);
  }
  label();
  if (gone) el.classList.add('gone');
  else setTimeout(() => { el.classList.add('on'); text.textContent = current = Object.values(o.sections)[0] || ''; hushLater(8000); }, 1400);

  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && o.sections[e.target.id]) set(o.sections[e.target.id]); }, { rootMargin: '-45% 0px -45% 0px' });
  for (const id of Object.keys(o.sections)) { const s = document.getElementById(id); if (s) io.observe(s); }

  const joke = () => { if (writing) return; current = ''; set(o.jokes[jokeAt++ % o.jokes.length]); };
  const comeBack = () => { gone = false; label(); try { sessionStorage.removeItem(KEY); } catch {} el.classList.remove('gone'); el.classList.add('on'); };
  el.querySelector('.m-btn').addEventListener('click', joke);
  el.querySelector('.m-x').addEventListener('click', () => {
    gone = true; el.classList.add('gone'); label();
    try { sessionStorage.setItem(KEY, '1'); } catch {}
    if (head) { head.classList.remove('wave'); void head.offsetWidth; head.classList.add('wave'); }
  });
  if (head) head.addEventListener('click', () => {
    if (writing) return;
    if (gone) { comeBack(); current = ''; set((o.back || ['Hi again!'])[Math.floor(Math.random() * (o.back || [1]).length)]); }
    else joke();
  });

  // the message box
  const form = el.querySelector('.m-form');
  if (!form) return { open() {} };
  const msg = form.elements.message, from = form.elements.from, send = form.querySelector('.m-send');
  function open() {
    if (gone) comeBack();
    writing = true; clearTimeout(hush);
    el.classList.add('on', 'writing'); el.classList.remove('quiet');
    form.hidden = false; current = ''; set(S.prompt, true);
    setTimeout(() => msg.focus(), 260);
  }
  const close = (line) => { writing = false; form.hidden = true; el.classList.remove('writing'); current = ''; set(line, true); };
  el.querySelector('.m-ask').addEventListener('click', open);
  form.querySelector('.m-cancel').addEventListener('click', () => close(S.cancelled));
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(S.cancelled); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (msg.value.trim().length < 2) { current = ''; set(S.empty, true); return msg.focus(); }
    const data = new FormData(form);
    data.append('t', String(Date.now() - loaded));
    send.disabled = true; current = ''; set(S.sending, true);
    try {
      const res = await (await fetch(o.endpoint, { method: 'POST', body: data })).json().catch(() => ({ error: 'fail' }));
      if (res.ok) { const reply = /@/.test(from.value); form.reset(); close(reply ? S.ok : S.okNoReply); }
      else { current = ''; set(S[res.error] || S.fail, true); }
    } catch { current = ''; set(S.fail, true); }
    send.disabled = false;
  });
  return { open };   // wire a "Leave a message" button in your contact section to this
}

/* ---- styles: copy into your stylesheet ----
.mascot { position: fixed; z-index: 60; left: 16px; bottom: 0; display: flex; align-items: flex-end; pointer-events: none;
  transform: translateY(110%); transition: transform .6s cubic-bezier(.2, 1.4, .4, 1) }
.mascot.on { transform: none } .mascot.gone { transform: translateY(130%) }
.m-btn { pointer-events: auto; border: 0; padding: 0; background: none; cursor: pointer; width: clamp(92px, 11vw, 132px) }
.m-btn img { width: 100%; height: auto; filter: drop-shadow(0 8px 20px rgba(0,0,0,.45)) }
.m-say { pointer-events: auto; position: relative; max-width: min(300px, 62vw); margin: 0 0 40px -14px; padding: 12px 34px 12px 15px;
  border-radius: 18px 18px 18px 4px; background: #fff8ec; color: #1a0a2a; border: 2px solid #1a0a2a; box-shadow: 4px 4px 0 #ff3d8b;
  font: 600 14.5px/1.35 system-ui; transform-origin: 0 100%; transition: transform .25s, opacity .25s }
.m-say.swap, .mascot.quiet .m-say { transform: scale(0); opacity: 0 }
.mascot.writing .m-say { max-width: min(360px, 84vw) } .mascot.writing .m-ask { display: none }
.m-say b { display: block; font: 700 10px monospace; letter-spacing: .14em; text-transform: uppercase; color: #ff3d8b }
.m-x { position: absolute; top: 4px; right: 6px; border: 0; background: none; font-size: 18px; cursor: pointer }
.m-ask, .m-cancel { border: 0; background: none; padding: 0; cursor: pointer; font: 700 12.5px monospace; text-decoration: underline }
.m-ask { display: block; margin-top: 8px; color: #c2185b }
.m-form { display: grid; gap: 8px; margin-top: 10px } .m-form[hidden] { display: none }
.m-form textarea, .m-form input { width: 100%; padding: 9px 11px; border-radius: 10px; border: 2px solid #1a0a2a; font: 500 15px/1.4 system-ui }
.m-hp { position: absolute !important; left: -9999px !important; opacity: 0 }
.m-row { display: flex; gap: 8px; align-items: center }
.m-send { padding: 9px 14px; border-radius: 999px; border: 2px solid #1a0a2a; background: #ffd23f; font: 700 12px monospace; cursor: pointer }
.m-head { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #ffd23f; cursor: pointer; position: relative;
  background: #ff3d8b no-repeat; background-size: 165%; background-position: 40% 27%; }   -- tune size and position until the face fills the circle
.m-head.away::after { content: ""; position: absolute; top: -2px; right: -2px; width: 11px; height: 11px; border-radius: 50%; background: #5be08a }
.m-head.wave { animation: m-wave .7s ease-in-out 2 } @keyframes m-wave { 50% { transform: rotate(-14deg) scale(1.15) } }
@media (prefers-reduced-motion: reduce) { .mascot, .m-say { transition: none } .m-head { animation: none } }
*/
