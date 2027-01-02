// Feedback: notes made while playing, kept on this device until they are copied out or deleted.
// A note is a kind, a description and, if wanted, a picture of the game. "Copy all" is plain text; the pictures go on one numbered sheet, because a clipboard carries one picture at a time.
{
const $ = i => document.getElementById(i), KEY = 'rescue-crew.feedback', KINDS = ['Bug', 'Feature', 'Other'], WIDE = 960;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const load = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
let notes = []; try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const Feedback = globalThis.Feedback = {
  open: false, from: '', alive: null, draft: null, at: -1, aiming: false, last: null, game: null, // game: what js/main.js lends it (play, shot, where, resume)
  get notes() { return notes; },
  keep() { try { localStorage.setItem(KEY, JSON.stringify(notes)); return true; } catch { return false; } },
  show(from, alive) { this.from = from; this.alive = alive; this.open = true; $(from).hidden = true; $('fb').hidden = false; this.say(''); notes.length ? this.list() : this.edit(-1); },
  shut() { if (!this.open) return; this.open = false; if ($('fb').contains(document.activeElement)) document.activeElement.blur(); $('fb').hidden = true; $('fbView').hidden = true; if (Menu.sel && $('fb').contains(Menu.sel)) Menu.clear(); if (this.from === 'title') $('title').hidden = false; },
  close() { const from = this.from; this.shut(); this.draft = null; $(from).hidden = false; this.point($(from === 'title' ? 'fbT' : 'fbP')); },
  point(e) { if (Input.last === 'pad') Menu.focus(e); else e?.focus({ preventScroll: true }); },
  tick() { if (this.open && this.alive && !this.alive()) this.shut(); },
  back() { if (!$('fbView').hidden) { $('fbView').hidden = true; return; } if (this.draft && notes.length) this.list(); else this.close(); },
  say(t) { $('fbSay').textContent = t; },
  page(form) { $('fbList').hidden = form; $('fbForm').hidden = !form; },

  list() {
    this.draft = null; this.page(false); Log.pack(notes); $('fbAll').replaceChildren(...notes.map((n, i) => { const b = el('button', 'note'); b.append(el('b', 'kind k' + n.kind, n.kind), el('span', '', n.text)); if (n.shot) { const im = el('img'); im.src = n.shot; im.alt = ''; b.append(im); } b.onclick = () => { this.say(''); this.edit(i); }; return b; }));
    $('fbPics').hidden = !notes.some(n => n.shot); $('fbWipe').textContent = 'Delete all'; this.point($('fbNew'));
  },
  edit(i) {
    this.at = i; this.draft = i < 0 ? { kind: 'Bug', text: '', shot: '', where: this.game.where(), mark: Log.mark() } : { ...notes[i] }; this.page(true); $('fbText').value = this.draft.text; $('fbDel').hidden = i < 0; $('fbDel').textContent = 'Delete'; this.form();
    this.point($('fbKinds').children[KINDS.indexOf(this.draft.kind)]);
  },
  form() {
    const d = this.draft, live = this.game.play(); $('fbKinds').replaceChildren(...KINDS.map(k => { const b = el('button', 'tab', k); b.setAttribute('aria-pressed', k === d.kind); b.onclick = () => { d.kind = k; [...$('fbKinds').children].forEach(c => c.setAttribute('aria-pressed', c === b)); }; return b; }));
    $('fbShot').hidden = !d.shot; if (d.shot) $('fbImg').src = d.shot; $('fbTake').hidden = !!d.shot || !live && !this.last; $('fbAgain').hidden = !live && !this.last; this.ready();
  },
  ready() { $('fbSave').disabled = !this.draft.text.trim(); },
  save() {
    const d = this.draft; d.text = d.text.trim(); if (!d.text) return; const n = { kind: d.kind, text: d.text, shot: d.shot, where: d.where, mark: d.mark }, i = this.at < 0 ? notes.length : this.at; notes[i] = n; this.say('');
    if (!this.keep()) { if (n.shot) { n.shot = ''; this.say(this.keep() ? 'Saved without the photo: no room left' : 'Not saved: this browser keeps nothing'); } else this.say('Not saved: this browser keeps nothing'); } this.list();
  },
  // The first photo is of the view behind the menu. For another, the game carries on until it is paused again, and that is the new photo
  take() { const s = this.game.play() ? this.game.shot() : this.last; if (!s) return; this.draft.shot = s.toDataURL('image/jpeg', .72); this.form(); this.point($('fbAgain')); },
  again() { if (!this.game.play()) return this.take(); this.aiming = true; this.open = false; $('fb').hidden = true; Menu.clear(); this.game.resume(); },
  paused() { this.last = this.game.shot(); if (!this.aiming) return; this.aiming = false; const d = this.draft; if (!d) return; d.shot = this.last.toDataURL('image/jpeg', .72); this.open = true; $('pause').hidden = true; $('fb').hidden = false; this.page(true); this.form(); this.point($('fbSave').disabled ? $('fbAgain') : $('fbSave')); },
  drop() { this.aiming = false; this.shut(); this.draft = null; this.last = null; }, // the rescue has ended

  sure(b, go) { if (b.dataset.sure) { delete b.dataset.sure; go(); } else { const t = b.textContent; b.dataset.sure = 1; b.textContent = 'Sure?'; setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = t; } }, 2500); } },
  get text() { let p = 0; return `Rescue Crew feedback\n\n${notes.map((n, i) => `${i + 1}. ${n.kind} (${n.where}${n.shot ? `, photo ${++p}` : ''})\n${n.text}${Log.about(n.mark)}`).join('\n\n')}\n${Log.packed}`; },
  async copy() {
    const t = this.text; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; $('fb').append(a); a.select(); try { ok = document.execCommand('copy'); } catch {} a.remove(); }
    this.say(ok ? 'Copied' : 'This browser would not allow copying');
  },
  async sheet() {
    const l = notes.filter(n => n.shot), pics = await Promise.all(l.map(n => load(n.shot))), cols = l.length > 1 ? 2 : 1, h = Math.max(...pics.map(p => p ? WIDE * p.height / p.width : 0)) + 64, c = el('canvas'), x = c.getContext('2d'); c.width = WIDE * cols; c.height = Math.ceil(l.length / cols) * h; x.fillStyle = '#10202e'; x.fillRect(0, 0, c.width, c.height); x.font = '700 30px Nunito,sans-serif'; x.textBaseline = 'middle';
    l.forEach((n, i) => { const X = i % cols * WIDE, Y = (i / cols | 0) * h; let t = `Photo ${i + 1}: ${n.kind}. ${n.text.replace(/\s+/g, ' ')}`; while (t.length > 8 && x.measureText(t).width > WIDE - 40) t = t.slice(0, -4).trimEnd() + '...'; x.fillStyle = '#f3fbf7'; x.fillText(t, X + 20, Y + 32); if (pics[i]) x.drawImage(pics[i], X + 4, Y + 64, WIDE - 8, (WIDE - 8) * pics[i].height / pics[i].width); });
    return new Promise(done => c.toBlob(done, 'image/png'));
  },
  async copyPics() { this.say('...'); try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': this.sheet() })]); this.say('Photos copied, as one picture'); } catch { this.say('This browser would not allow copying photos'); } } // Safari only allows it if the picture is handed over as a promise, inside the tap
};
const T = $('fbText'); T.oninput = () => { if (Feedback.draft) { Feedback.draft.text = T.value; Feedback.ready(); } }; T.onkeyup = e => e.stopPropagation(); T.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') T.blur(); }; T.onblur = () => scrollTo(0, 0); // the on-screen keyboard pushes the page up
$('fbNew').onclick = () => { Feedback.say(''); Feedback.edit(-1); }; $('fbSave').onclick = () => Feedback.save(); $('fbTake').onclick = () => Feedback.take(); $('fbAgain').onclick = () => Feedback.again(); $('fbOff').onclick = () => { Feedback.draft.shot = ''; Feedback.form(); Feedback.point($('fbTake').hidden ? $('fbSave') : $('fbTake')); };
$('fbDel').onclick = e => Feedback.sure(e.currentTarget, () => { notes.splice(Feedback.at, 1); Feedback.keep(); if (!notes.length) Log.clear(); notes.length ? Feedback.list() : Feedback.close(); }); $('fbWipe').onclick = e => Feedback.sure(e.currentTarget, () => { notes = []; Log.clear(); Feedback.keep(); Feedback.close(); });
$('fbCopy').onclick = () => Feedback.copy(); $('fbPics').onclick = () => Feedback.copyPics(); $('fbBack').onclick = $('fbCancel').onclick = () => Feedback.back(); $('fbImg').parentElement.onclick = () => { $('fbBig').src = Feedback.draft.shot; $('fbView').hidden = false; Feedback.point($('fbView')); }; $('fbView').onclick = () => { $('fbView').hidden = true; Feedback.point($('fbImg').parentElement); };
}
