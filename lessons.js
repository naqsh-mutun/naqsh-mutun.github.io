/* نَقْش — دروس المشاهدة وأسئلتها واختباراتها. A lesson may have questions after it, and an exam which a student
   knows of only when the teacher opens it for him. */
(() => {
  const KN = { mc: 'اختيار من متعدد', tf: 'صح أو خطأ', vo: 'جواب بصوته' };
  const PART = 1048576, FILE_MAX = 400;
  const all = () => state.videos || (state.videos = []);
  const find = id => all().find(v => v.id === id);
  const list = (v, x) => (x ? v.ex : v.qs) || [];
  const stu = id => state.students.find(s => s.id === id);
  const btn = (js, txt, c = 'btn-soft', x = '') => `<button type="button" class="${c}" onclick="${js}" ${x}>${txt}</button>`;
  const nStars = n => n === 1 ? 'نجمة واحدة' : n === 2 ? 'نجمتان' : n < 11 ? n + ' نجوم' : n + ' نجمة';
  const count = (n, a, b, c, d) => n === 1 ? a : n === 2 ? b : n < 11 ? n + ' ' + c : n + ' ' + d;
  const nQs = n => n ? count(n, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالاً') : 'بلا أسئلة';
  const nMin = n => count(n, 'دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة');
  const clockText = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const filmUrl = id => PUSH_URL + '/v/' + id;
  const voices = part => Object.values((part && part.vo) || {});
  const right = part => Number(part.r || 0) + voices(part).filter(a => a.ok === true).length;
  const waiting = part => voices(part).filter(a => a.a && a.ok === undefined).length;

  function setRes(v, id, patch) {
    const k = v.id + '|' + id;
    state.vres = { ...(state.vres || {}), [k]: { ...((state.vres || {})[k] || {}), ...patch } };
    saveState();
  }

  async function films(body, key) { // the server's word on the videos
    try {
      const res = await fetch(PUSH_URL + '/v', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, room: await pushRoom(key || getClassKey()) }) });
      return res.ok ? await res.json() : null;
    } catch (e) { return null; }
  }

  /* =============== The teacher =============== */
  let page = null; // { k: 'edit', d } or { k: 'qs', id, x, n: the question he is writing, bulk }
  let up = null; // the video on its way: { id, size, i, pct, file, stop }
  const home = () => { page = null; };
  const go = p => { page = p; render(); window.scrollTo(0, 0); };
  const blankQ = k => ({ k: k || 'mc', q: '', o: ['', '', '', ''], a: 0, at: -1 });

  function teacher(kind) {
    if (page && page.k === 'qs' && !find(page.id)) page = null;
    if (page) return page.k === 'edit' ? editPage() : qsPage();
    const gate = `
      <div class="note-warn" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin:0;">
        <span>${state.videoOn ? '👁️ دروس المشاهدة والاختبارات ظاهرة للطلاب.' : '🙈 دروس المشاهدة والاختبارات مخفية عن الطلاب الآن، ولا يتغير شيء في شاشاتهم.'}</span>
        ${btn('VL.gate()', state.videoOn ? 'أخفها عنهم' : 'أظهرها للطلاب', state.videoOn ? 'btn-outline btn-sm' : 'btn-gold btn-sm')}
      </div>`;
    const vs = all().slice().sort((a, b) => b.createdAt - a.createdAt);
    if (kind === 'exam') return gate + (vs.map(examCard).join('') || empty('أضف درس مشاهدة أولاً، ثم اكتب أسئلة اختباره.'));
    return gate + btn('VL.add()', '➕ أضف درس مشاهدة', 'btn-gold big-btn', 'style="width:100%;"') + `<div id="vlUp" ${up ? '' : 'hidden'}>${upHtml()}</div>` + (vs.map(watchCard).join('') || empty('لا دروس مشاهدة بعد.'));
  }
  const empty = t => `<div class="gold-card"><p style="margin:0;">${t}</p></div>`;
  const title = (icon, t) => `<h3 class="sec-title"><span class="sec-accent"></span>${icon} ${esc(t)}</h3>`;
  const who = v => (v.to || []).map(stu).filter(s => s && !s.archived);

  function starRow(s, key) {
    const n = Number((s.lessonStars || {})[key]) || 0, f = d => `VL.star('${s.id}','${key}',${d})`;
    return `<span style="display:inline-flex; align-items:center; gap:6px;">${btn(f(-1), '−', 'btn-soft btn-sm', `aria-label="أنقص نجمة" ${n ? '' : 'disabled'}`)}<strong style="min-width:44px; text-align:center;">⭐ ${n}</strong>${btn(f(1), '+', 'btn-soft btn-sm', 'aria-label="زد نجمة"')}</span>`;
  }

  function voiceRows(v, s, part, name, qs) {
    return Object.keys((part && part.vo) || {}).filter(q => part.vo[q].a).map(q => {
      const a = part.vo[q], x = qs.find(y => y.id === q), f = ok => `VL.judge('${v.id}','${s.id}','${name}','${q}',${ok})`;
      return `<div style="background:var(--bg-soft); border-radius:12px; padding:10px 12px; margin-top:8px;">
        <div style="font-weight:700; margin-bottom:6px;">🎙️ ${esc(x ? x.q : 'سؤال محذوف')}</div>${mediaPlayerHtml(a.a, 'اسمع جوابه')}
        <div style="display:flex; gap:8px; margin-top:8px;">${btn(f(true), '✓ صحيح', a.ok === true ? 'btn-primary btn-sm' : 'btn-outline btn-sm')}${btn(f(false), '✗ خطأ', a.ok === false ? 'btn-danger btn-sm' : 'btn-outline btn-sm')}</div></div>`;
    }).join('');
  }

  function watchCard(v) {
    const later = Number(v.at) > serverNow();
    return `<div class="gold-card" data-noedit>
      ${title('🎬', v.title)}
      <p style="margin:0 0 10px; color:var(--text-muted); font-size:14.5px;">${v.src === 'yt' ? 'من يوتيوب' : `في خادم التطبيق (${fmtSize(v.size)})`}${later ? ` — يصل ${formatDateTime(v.at)}` : ''}</p>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">${btn(`VL.qs('${v.id}', 0)`, `❓ أسئلة الدرس (${list(v).length})`, list(v).length ? 'btn-soft' : 'btn-gold')}${btn(`VL.test('${v.id}', 'watch')`, '👁️ جرّبه كطالب')}${btn(`VL.edit('${v.id}')`, '✏️ تعديل')}${btn(`VL.drop('${v.id}')`, '🗑️', 'btn-danger', 'aria-label="حذف الدرس"')}</div>
      ${who(v).map(s => {
        const r = vres(v, s.id), q = r.q;
        return `<div style="border-top:1px solid var(--gold-border); margin-top:12px; padding-top:10px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;"><strong>${esc(s.name)}</strong>${starRow(s, v.id)}</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
            <span class="badge ${r.w ? 'badge-emerald' : 'badge-muted'}">${r.w ? '✓ شاهده ' + formatDateTime(r.w) : 'لم يشاهده'}</span>
            ${q ? `<span class="badge badge-emerald">الصحيح ${right(q)} من ${q.n}</span>${q.tries > 1 ? `<span class="badge badge-muted">أول مرة ${q.first}، وأعاد ${count(q.tries - 1, 'مرة', 'مرتين', 'مرات', 'مرة')}</span>` : ''}${waiting(q) ? '<span class="badge badge-gold">🎙️ ينتظر حكمك</span>' : ''}` : r.w && list(v).length ? '<span class="badge badge-gold">لم يجب بعد</span>' : ''}
          </div>${q ? voiceRows(v, s, q, 'q', list(v)) : ''}</div>`;
      }).join('') || '<p style="margin:10px 0 0;">لم تختر له طلاباً.</p>'}
    </div>`;
  }

  function examCard(v) {
    const n = list(v, 1).length;
    return `<div class="gold-card" data-noedit>
      ${title('📝', v.title)}
      <p style="margin:0 0 10px; color:var(--text-muted); font-size:14.5px;">${nQs(n)}${n ? `، ${v.min ? 'الوقت ' + nMin(v.min) : 'بلا وقت'}` : ''}. لا يعلم به الطالب حتى تفتحه له.</p>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">${btn(`VL.qs('${v.id}', 1)`, '✏️ الأسئلة والوقت', n ? 'btn-soft' : 'btn-gold')}${n ? btn(`VL.test('${v.id}', 'exam')`, '👁️ جرّبه كطالب') + btn(`VL.openAll('${v.id}')`, '🔓 افتحه للجميع') : ''}</div>
      ${who(v).map(s => {
        const r = vres(v, s.id), on = examOpen(v, s.id), x = r.ex, begun = on && r.st && r.st.g === r.open;
        return `<div style="border-top:1px solid var(--gold-border); margin-top:12px; padding-top:10px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;"><strong>${esc(s.name)}</strong>
            ${btn(`VL.open('${v.id}','${s.id}')`, on ? '🔓 مفتوح، أغلقه' : x ? '↻ ائذن له بإعادته' : '🔒 افتح له الاختبار', on ? 'btn-primary btn-sm' : 'btn-outline btn-sm', n ? '' : 'disabled')}</div>
          ${on || x ? `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:6px;">
            ${on ? `<span class="badge badge-gold">${begun ? '⏳ بدأ ' + formatDateTime(r.st.at) : 'لم يبدأ بعد'}</span>` : ''}
            ${x ? `<span class="badge badge-emerald">${on ? 'السابق: ' : ''}الصحيح ${right(x)} من ${x.n}</span><span class="badge badge-muted">${formatDateTime(x.at)}</span>${x.late ? '<span class="badge badge-muted">انتهى وقته</span>' : ''}${waiting(x) ? '<span class="badge badge-gold">🎙️ ينتظر حكمك</span>' : ''}${starRow(s, v.id + '_x')}` : ''}</div>` : ''}
          ${x ? voiceRows(v, s, x, 'ex', list(v, 1)) : ''}</div>`;
      }).join('')}
    </div>`;
  }

  /* ---------- Adding a lesson ---------- */
  function add() { go({ k: 'edit', d: { id: '', title: '', src: 'app', url: '', file: null, info: '', bad: '', to: activeStudents().map(s => s.id), at: '' } }); }
  const two = n => String(n).padStart(2, '0');
  function edit(id) {
    const v = find(id), t = new Date(Number(v.at) || 0);
    go({ k: 'edit', d: { id, title: v.title, src: v.src, to: (v.to || []).slice(), at: Number(v.at) > serverNow() ? `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}T${two(t.getHours())}:${two(t.getMinutes())}` : '' } });
  }

  function editPage() {
    const d = page.d, pick = (k, label) => btn(`VL.set('src','${k}')`, label, d.src === k ? 'btn-primary' : 'btn-soft', `aria-pressed="${d.src === k}"`);
    return `<div class="gold-card" data-noedit data-touched="1">
      ${title('🎬', d.id ? 'تعديل الدرس' : 'درس مشاهدة جديد')}
      <label class="field-label" for="vlTitle">عنوان الدرس</label>
      <input id="vlTitle" maxlength="90" value="${esc(d.title)}" placeholder="مثل: شرح باب الآداب" oninput="VL.type('title', this.value)" />
      ${d.id ? '' : `<div class="field-label" style="margin-top:14px;">الفيديو</div>
        <div class="chip-row">${pick('app', '📁 من جهازي')}${pick('yt', '🔗 رابط يوتيوب')}</div>
        ${d.src === 'yt' ? `<input id="vlUrl" dir="ltr" style="margin-top:10px;" value="${esc(d.url)}" aria-label="رابط يوتيوب" placeholder="https://youtu.be/..." oninput="VL.type('url', this.value)" />
          <p style="margin:8px 0 0; font-size:14.5px; color:var(--text-muted);">يحتاج الإنترنت دائماً، وقد تظهر فيه إعلانات يوتيوب.</p>`
        : `<label class="btn btn-soft" style="cursor:pointer; margin-top:10px; width:100%;">${d.file ? '🔁 اختر غيره' : '📁 اختر الفيديو'}<input type="file" accept="video/*" style="display:none;" onchange="VL.file(this.files[0])" /></label>
          <p id="vlInfo" style="margin:8px 0 0; font-size:14.5px;">${d.info || `الحد ${FILE_MAX} ميجا للفيديو. وكلما صغر حجمه كان أسرع عند الطلاب.`}</p>
          ${d.bad ? `<div class="note-warn" style="margin-top:8px;">${d.bad}</div>` : ''}`}`}
      <div class="field-label" style="margin-top:14px;">لمن؟</div>
      <div class="chip-row">${activeStudents().map(s => btn(`VL.to('${s.id}')`, (d.to.includes(s.id) ? '✓ ' : '') + esc(s.name), d.to.includes(s.id) ? 'btn-primary btn-sm' : 'btn-soft btn-sm', `aria-pressed="${d.to.includes(s.id)}"`)).join('')}</div>
      <label class="field-label" for="vlAt" style="margin-top:14px;">متى يصل؟ (الفارغ = الآن)</label>
      <input id="vlAt" type="datetime-local" value="${esc(d.at)}" onchange="VL.type('at', this.value)" />
      <div style="display:flex; flex-direction:column; gap:10px; margin-top:16px;">${btn('VL.save()', d.id ? '💾 حفظ' : 'حفظ، ثم الأسئلة', 'btn-primary big-btn')}${btn('VL.back()', 'رجوع')}</div>
    </div>`;
  }

  async function file(f) { // does it play here, and will it play on the other phones?
    if (!f || !page || page.k !== 'edit') return;
    const d = page.d;
    d.file = null; d.bad = '';
    if (f.size > FILE_MAX * PART) { d.bad = `حجم الفيديو ${fmtSize(f.size)}، والحد ${FILE_MAX} ميجا. قصّره أو اختر جودة أقل.`; d.info = ''; return render(); }
    d.info = '⏳ أفحص الفيديو...';
    render();
    const url = URL.createObjectURL(f), el = document.createElement('video');
    const len = await new Promise(done => {
      el.muted = true; el.playsInline = true; el.preload = 'metadata';
      el.onloadedmetadata = () => done(el.videoWidth ? el.duration : 0);
      el.onerror = () => done(0);
      setTimeout(() => done(0), 15000);
      el.src = url;
    });
    URL.revokeObjectURL(url);
    const read = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsBinaryString(b); });
    const ends = await read(f.slice(0, 3 * PART)) + await read(f.slice(Math.max(0, f.size - 6 * PART)));
    if (!page || page.d !== d) return;
    const hevc = /hvc1|hev1/.test(ends);
    if (!len && !hevc) { d.info = ''; d.bad = 'هذا الملف لا يعمل هنا. اختر فيديو بصيغة MP4.'; return render(); }
    d.file = f;
    d.len = Math.round(len) || 0;
    if (!d.title.trim()) d.title = f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').slice(0, 90);
    d.info = `✓ ${esc(f.name)} — ${fmtSize(f.size)}${d.len ? `، مدته ${clockText(d.len)}` : ''}`;
    if (hevc) d.bad = '⚠️ صُوّر هذا الفيديو بصيغة الآيفون الحديثة (HEVC)، وقد لا يعمل في بعض أجهزة الطلاب. الأضمن: إعدادات الآيفون ← الكاميرا ← التنسيقات ← «الأكثر توافقاً»، ثم صوّر، أو حوّله إلى MP4.';
    render();
  }

  const ytId = s => { const m = /(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/.exec(String(s)); return m ? m[1] : ''; };

  function note(v) { // tells his students, now or when it is due
    if (state.videoOn) pushCall({ do: 'note', id: v.id + (v.rev ? '-' + v.rev : ''), to: v.to, at: Number(v.at) > serverNow() ? v.at : 0, go: 'lessons', title: '🎬 درس جديد من المعيد', body: v.title });
  }
  const unnote = v => { if (Number(v.at) > serverNow()) pushCall({ do: 'cancel', id: v.id + (v.rev ? '-' + v.rev : '') }); };

  async function save() {
    const d = page.d, name = d.title.trim(), at = d.at ? new Date(d.at).getTime() : 0;
    if (!name) return showToast('اكتب عنوان الدرس.');
    if (!d.to.length) return showToast('اختر طالباً على الأقل.');
    if (d.id) {
      const v = find(d.id), fresh = d.to.some(x => !(v.to || []).includes(x)), moved = (at || 0) !== (Number(v.at) > serverNow() ? v.at : 0);
      unnote(v);
      Object.assign(v, { title: name, to: d.to });
      if (moved) v.at = at;
      if (moved || fresh) { v.rev = Date.now(); note(v); }
      saveState();
      home(); render();
      return showToast('حُفظ التعديل ✓');
    }
    const v = { id: newMediaId('v'), title: name, src: d.src, to: d.to, at, createdAt: Date.now(), len: d.len || 0 };
    if (d.src === 'yt') {
      v.vid = ytId(d.url);
      if (!v.vid) return showToast('ألصق رابط يوتيوب صحيحاً.');
      return added(v);
    }
    if (!d.file) return showToast('اختر الفيديو أولاً.');
    if (up) return showToast('انتظر حتى يكتمل رفع الفيديو السابق.');
    v.size = d.file.size;
    v.vid = Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x => x.toString(16).padStart(2, '0')).join('');
    up = { v, file: d.file, done: 0, err: '' };
    home(); render();
    send();
  }

  function added(v) {
    state.videos = [v, ...all()];
    saveState();
    note(v);
    showToast('أُضيف الدرس ✓ أضف أسئلته الآن');
    if (activeTab === 'lessons' && (!page || page.k === 'edit')) go({ k: 'qs', id: v.id, x: 0, n: blankQ() });
  }

  function upHtml() {
    if (!up) return '';
    const pct = Math.floor(up.done / Math.ceil(up.v.size / PART) * 100);
    return `<div class="gold-card"><strong>${up.err ? '⚠️ توقف رفع الفيديو' : '⬆️ يُرفع الفيديو'}: ${esc(up.v.title)}</strong>
      <div style="height:12px; border-radius:9px; background:var(--bg-soft); overflow:hidden; margin:10px 0;"><div style="height:100%; width:${pct}%; background:var(--gold);"></div></div>
      <p style="margin:0 0 10px; font-size:14.5px;">${up.err ? esc(up.err) : `${pct}%. أبقِ التطبيق مفتوحاً حتى يكتمل.`}</p>
      ${up.err ? btn('VL.more()', '↻ أكمل الرفع', 'btn-primary btn-sm') + ' ' : ''}${btn('VL.stopUp()', 'إلغاء', 'btn-soft btn-sm')}</div>`;
  }
  const upDraw = () => { const x = document.getElementById('vlUp'); if (x) { x.hidden = !up; x.innerHTML = upHtml(); } };

  async function send() { // in parts of 1 MB, and it goes on from where it stopped
    const u = up, n = Math.ceil(u.v.size / PART);
    const fail = t => { if (up === u) { u.err = t; upDraw(); } };
    u.err = '';
    upDraw();
    if (!u.begun) {
      const r = await films({ do: 'start', id: u.v.vid, size: u.v.size });
      if (up !== u) return;
      if (!r || !r.ok) return fail(!r ? 'تأكد من الإنترنت، ثم أكمل.' : r.why === 'full' ? 'امتلأت مساحة الفيديو. احذف درساً قديماً، ثم أكمل.' : r.why === 'owner' ? 'هذا الخادم لحلقة أخرى.' : 'لم يقبل الخادم الفيديو.');
      u.begun = true;
      u.left = Array.from({ length: n }, (_, i) => i);
    }
    const work = async () => {
      while (up === u && !u.err && u.left.length) {
        const i = u.left.shift();
        let ok = false;
        for (let t = 0; t < 4 && !ok && up === u; t++) {
          if (t) await new Promise(z => setTimeout(z, 1500 * t));
          try {
            const res = await fetch(filmUrl(u.v.vid) + '/' + i, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: await new Response(u.file.slice(i * PART, (i + 1) * PART)).arrayBuffer() });
            ok = res.ok && (await res.json()).ok;
          } catch (e) {}
        }
        if (!ok) { u.left.unshift(i); return fail('انقطع الإنترنت. أكمل من حيث توقف.'); }
        u.done++;
        upDraw();
      }
    };
    await Promise.all([work(), work(), work()]);
    if (up !== u || u.err) return;
    const r = await films({ do: 'end', id: u.v.vid });
    if (up !== u) return;
    if (!r || !r.ok) return fail('بقيت خطوة أخيرة. اضغط «أكمل الرفع».');
    up = null;
    upDraw();
    added(u.v);
  }

  /* ---------- Writing the questions ---------- */
  const parse = raw => String(raw).split('\n').map(x => x.trim()).filter(Boolean).map(line => { // question = right / wrong / wrong
    const m = line.match(/^(.+?)\s*=\s*(.+)$/), c = m ? m[2].split(/\s*\/\s*/).filter(Boolean) : [];
    return m && c.length > 1 && new Set(c).size === c.length ? { q: m[1], o: c } : { bad: line };
  });

  function qsPage() {
    const v = find(page.id), x = page.x, qs = list(v, x), n = page.n;
    return `<div data-noedit data-touched="1" style="display:flex; flex-direction:column; gap:14px;">
      <div class="gold-card">${title(x ? '📝' : '❓', x ? 'أسئلة الاختبار' : 'أسئلة بعد الدرس')}
        <p style="margin:0 0 10px; color:var(--text-muted);">${esc(v.title)}</p>
        ${x ? `<div class="field-label">وقت الاختبار كله</div><div class="chip-row">${[0, 5, 10, 15, 20, 30].map(m => btn(`VL.min(${m})`, m ? nMin(m) : 'بلا وقت', (Number(v.min) || 0) === m ? 'btn-primary btn-sm' : 'btn-soft btn-sm', `aria-pressed="${(Number(v.min) || 0) === m}"`)).join('')}</div>
          <div style="display:flex; align-items:center; gap:8px; margin:10px 0 14px;"><label for="vlMin" style="flex:none;">أو اكتب الدقائق:</label><input id="vlMin" inputmode="numeric" style="width:90px;" value="${Number(v.min) || ''}" onchange="VL.min(this.value)" /></div>` : ''}
        ${qs.map((q, i) => `<div style="border-top:1px solid var(--gold-border); padding:10px 0;">
          <div style="display:flex; gap:8px; align-items:flex-start;"><strong style="flex:1; min-width:0; overflow-wrap:anywhere;">${i + 1}. ${esc(q.q)}</strong>${btn(`VL.fix(${i})`, '✏️', 'btn-soft btn-sm', 'aria-label="تعديل السؤال"')}${btn(`VL.del(${i})`, '🗑️', 'btn-soft btn-sm', 'aria-label="حذف السؤال"')}</div>
          <div style="font-size:14.5px; color:var(--text-muted); overflow-wrap:anywhere;">${q.k === 'vo' ? '🎙️ يجيب بصوته، وتحكم أنت' : `✓ ${esc(q.o[q.a])}${q.k === 'mc' ? ` &nbsp; ✗ ${q.o.filter((_, j) => j !== q.a).map(esc).join('، ')}` : ''}`}</div></div>`).join('') || '<p style="margin:0;">لا أسئلة بعد.</p>'}
        ${x && !qs.length && list(v).length ? btn('VL.copy()', '📋 انسخ أسئلة الدرس إلى الاختبار', 'btn-outline', 'style="width:100%; margin-top:10px;"') : ''}
      </div>
      <div class="gold-card">${title(n.at < 0 ? '➕' : '✏️', n.at < 0 ? 'سؤال جديد' : 'تعديل السؤال ' + (n.at + 1))}
        <div class="chip-row" style="margin-bottom:10px;">${Object.keys(KN).map(k => btn(`VL.kind('${k}')`, KN[k], n.k === k ? 'btn-primary btn-sm' : 'btn-soft btn-sm', `aria-pressed="${n.k === k}"`)).join('')}</div>
        <input id="vlQ" maxlength="300" aria-label="السؤال" placeholder="اكتب السؤال" value="${esc(n.q)}" oninput="VL.typeQ(-1, this.value)" />
        ${n.k === 'mc' ? `<p style="margin:10px 0 6px; font-size:14.5px;">الأول هو الصحيح، والتطبيق يخلط الترتيب.</p>${n.o.map((o, i) => `<input id="vlO${i}" maxlength="160" style="margin-bottom:8px;" aria-label="${i ? 'جواب خاطئ ' + i : 'الجواب الصحيح'}" placeholder="${i ? 'جواب خاطئ' + (i > 1 ? ' (اختياري)' : '') : '✓ الجواب الصحيح'}" value="${esc(o)}" oninput="VL.typeQ(${i}, this.value)" />`).join('')}`
        : n.k === 'tf' ? `<div class="chip-row" style="margin:10px 0;">${['صح', 'خطأ'].map((o, i) => btn(`VL.truth(${i})`, 'الجواب: ' + o, n.a === i ? 'btn-primary' : 'btn-soft', `aria-pressed="${n.a === i}"`)).join('')}</div>`
        : '<p style="margin:10px 0;">يسجّل الطالب جوابه بصوته، ثم تسمعه وتحكم عليه.</p>'}
        ${btn('VL.addQ()', n.at < 0 ? 'أضف السؤال' : '💾 حفظ السؤال', 'btn-primary big-btn', 'style="width:100%;"')}
        <details style="margin-top:14px;" ${page.bulk ? 'open' : ''}><summary style="cursor:pointer; font-weight:700; color:var(--emerald);">📋 ألصق أسئلة كثيرة مرة واحدة</summary>
          <p style="margin:8px 0; font-size:14.5px;">كل سؤال في سطر: السؤال = الجواب الصحيح / خطأ / خطأ</p>
          <textarea id="vlBulk" rows="5" aria-label="أسئلة كثيرة" oninput="VL.typeBulk(this.value)">${'\n' + esc(page.bulk || '')}</textarea>
          ${btn('VL.addBulk()', 'أضفها كلها', 'btn-outline', 'style="width:100%; margin-top:8px;"')}</details>
      </div>
      <div style="display:flex; flex-direction:column; gap:10px;">${qs.length ? btn(`VL.test('${v.id}', '${x ? 'exam' : 'qs'}')`, '👁️ جرّبها كطالب') : ''}${btn('VL.back()', '✓ تم', 'btn-gold big-btn')}</div></div>`;
  }

  function putQs(f) { const v = find(page.id), k = page.x ? 'ex' : 'qs', l = list(v, page.x).slice(); f(l); v[k] = l; saveState(); render(); }

  function addQ() {
    const n = page.n, q = n.q.trim();
    if (!q) return showToast('اكتب السؤال.');
    const out = { id: n.id || newMediaId('q'), k: n.k, q };
    if (n.k === 'mc') {
      out.o = n.o.map(x => x.trim()).filter(Boolean); out.a = 0;
      if (!n.o[0].trim() || out.o.length < 2) return showToast('اكتب الجواب الصحيح، وجواباً خاطئاً على الأقل.');
      if (new Set(out.o).size < out.o.length) return showToast('جوابان متشابهان، غيّر أحدهما.');
    }
    if (n.k === 'tf') { out.o = ['صح', 'خطأ']; out.a = n.a; }
    page.n = blankQ(n.k);
    putQs(l => { if (n.at < 0) l.push(out); else l[n.at] = out; });
    showToast(n.at < 0 ? 'أُضيف السؤال ✓' : 'حُفظ السؤال ✓');
  }

  /* ---------- Opening the exam ---------- */
  function openFor(v, id) {
    setRes(v, id, { open: serverNow() });
    pushCall({ do: 'note', id: newMediaId('x'), to: [id], go: 'home', title: '📝 أذن لك المعيد بالاختبار', body: v.title });
  }

  /* =============== The student =============== */
  function student(s, box) {
    const done = v => { const r = vres(v, s.id); return r.w && (r.q || !list(v).length); };
    return videosOf(s).filter(v => box === 'review' ? done(v) : box === 'new' && !done(v)).map(v => {
      const r = vres(v, s.id), n = list(v).length, stars = Number((s.lessonStars || {})[v.id]) || 0, xs = Number((s.lessonStars || {})[v.id + '_x']) || 0;
      return `<div class="gold-card" data-noedit>${title('🎬', v.title)}
        ${r.q || r.ex || stars || xs ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">${r.q ? `<span class="badge badge-emerald">الأسئلة: ${right(r.q)} من ${r.q.n}</span>` : ''}${r.ex ? `<span class="badge badge-gold">الاختبار: ${right(r.ex)} من ${r.ex.n}</span>` : ''}${waiting(r.q) + waiting(r.ex) ? '<span class="badge badge-muted">🎙️ جوابك الصوتي عند المعيد</span>' : ''}${stars + xs ? `<span class="badge badge-gold">⭐ ${nStars(stars + xs)} من المعيد</span>` : ''}</div>` : ''}
        <div style="display:flex; flex-direction:column; gap:10px;">${btn(`VL.run('${v.id}', 'watch')`, r.w ? '▶️ شاهده مرة أخرى' : '▶️ شاهد الدرس', r.w ? 'btn-soft' : 'btn-primary big-btn')}${r.w && n ? btn(`VL.run('${v.id}', 'qs')`, r.q ? '↻ أعد الأسئلة' : '❓ أجب عن الأسئلة', r.q ? 'btn-soft' : 'btn-gold big-btn') : ''}</div></div>`;
    }).join('');
  }

  /* ---------- One page over the app: watching, the questions, and the exam ---------- */
  let R = null; // what is running
  const css = document.createElement('style');
  css.textContent = `
    #vl { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 92; overflow-y: auto; -webkit-overflow-scrolling: touch; background: var(--bg-paper); color: var(--text-main); direction: rtl; }
    #vl .in { max-width: 720px; margin: 0 auto; padding: calc(env(safe-area-inset-top, 0px) + 14px) 14px 30px; box-sizing: border-box; }
    #vl .hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
    #vl .hd strong { flex: 1; min-width: 0; font-size: 19px; color: var(--emerald); overflow-wrap: anywhere; }
    #vl .film { position: relative; width: 100%; padding-top: 56.25%; background: #000; border-radius: 14px; overflow: hidden; }
    #vl .film video, #vl .film iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
    #vl .ln { height: 10px; border-radius: 9px; background: var(--bg-soft); overflow: hidden; margin: 12px 0; }
    #vl .ln i { display: block; height: 100%; width: 0; background: var(--gold); }
    #vl .q { font-size: 23px; line-height: 1.8; font-weight: 700; margin: 6px 0 16px; overflow-wrap: anywhere; }
    #vl .op { display: block; width: 100%; text-align: right; white-space: normal; margin: 0 0 10px; padding: 13px 15px; min-height: 54px; border-radius: 14px; border: 2px solid var(--gold-border); background: var(--bg-card); color: var(--text-main); font-size: 18px; font-weight: 700; overflow-wrap: anywhere; }
    #vl .op.on { border-color: var(--emerald); background: var(--emerald-light); }
    #vl .op.ok { border-color: #2f9d6a; background: var(--emerald-light); }
    #vl .op.no { border-color: var(--danger); background: var(--danger-bg); }
    #vl .op:disabled { opacity: 1; }
    #vl .big-btn { width: 100%; margin-top: 10px; }`;
  document.head.appendChild(css);

  const box = () => document.getElementById('vl');
  function paint(html) {
    let b = box();
    if (!b) { b = document.createElement('div'); b.id = 'vl'; b.setAttribute('data-noedit', ''); b.setAttribute('role', 'dialog'); document.body.appendChild(b); document.body.style.overflow = 'hidden'; }
    b.innerHTML = `<div class="in">${html}</div>`;
    b.scrollTop = 0;
  }
  const head = (t, x = '') => `<div class="hd"><strong>${esc(t)}</strong>${x}${R.mode === 'exam' && R.qs && !R.end ? '' : btn('VL.leave()', '✕', 'btn-soft btn-sm', 'aria-label="إغلاق"')}</div>`;

  function halt() { // everything that sounds or counts stops
    if (!R) return;
    clearInterval(R.timer);
    if (R.rec) { R.rec.off = true; try { R.rec.recorder.stop(); } catch (e) {} R.rec = null; }
    if (R.yt) { try { R.yt.destroy(); } catch (e) {} R.yt = null; }
    const v = box() && box().querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
  }

  function leave() {
    halt();
    R = null;
    if (box()) box().remove();
    document.body.style.overflow = '';
    render();
  }

  function run(id, mode, test) {
    const v = find(id), me = test ? '' : session.studentId;
    if (!v) return showToast('حُذف هذا الدرس.');
    document.querySelectorAll('audio').forEach(a => a.pause());
    halt();
    R = { v: id, me, test: !!test, mode };
    if (mode === 'watch') watch(); else if (mode === 'qs') ask(0); else exam();
  }
  const V = () => find(R.v) || { qs: [], ex: [] };
  const draft = () => 'naqsh_x_' + R.v + '_' + R.me;
  const placeKey = () => 'naqsh_v_' + R.v + '_' + R.me;

  function watch() {
    const v = V(), r = R, first = !r.test && !vres(v, r.me).w;
    let max = first ? Number(safeStorageGet(placeKey())) || 0 : 0, kept = max;
    const note = list(v).length ? 'تظهر الأسئلة عند انتهاء الدرس.' : '';
    paint(`${head(v.title)}
      <div class="film">${v.src === 'yt' ? '<div id="vlYt"></div>' : `<video id="vlFilm" playsinline preload="metadata" ${first ? '' : 'controls'} controlsList="nodownload" disablePictureInPicture src="${filmUrl(v.vid)}"></video>`}</div>
      <div class="ln"><i id="vlBar"></i></div>
      <div style="display:flex; justify-content:space-between;"><span id="vlTime"></span><span id="vlSay">${note}</span></div>
      ${first && v.src !== 'yt' ? `${btn('VL.play()', max > 3 ? '▶️ أكمل من حيث توقفت' : '▶️ شغّل الدرس', 'btn-primary big-btn', 'id="vlPlay"')}
        <div style="display:flex; gap:10px; margin-top:10px;">${btn('VL.rew()', '↩️ ارجع 10 ثوانٍ', 'btn-soft', 'style="flex:1;"')}${btn('VL.full()', '⛶ ملء الشاشة', 'btn-soft', 'style="flex:1;"')}</div>` : ''}
      ${r.test ? btn('VL.ended()', '⏭️ تجاوز إلى النهاية (للمعاينة)', 'btn-soft', 'style="width:100%; margin-top:10px;"') : ''}`);
    const show = (t, len) => {
      if (R !== r || !len || !document.getElementById('vlBar')) return;
      document.getElementById('vlBar').style.width = Math.min(100, t / len * 100) + '%';
      document.getElementById('vlTime').textContent = clockText(t) + ' / ' + clockText(len);
      if (first && max - kept > 4) { kept = max; safeStorageSet(placeKey(), String(Math.floor(max))); }
    };
    if (v.src === 'yt') return youtube(v, r, first, () => max, t => { max = t; }, show);
    const el = document.getElementById('vlFilm'), label = t => { const b = document.getElementById('vlPlay'); if (b) b.textContent = t; };
    if (max > 3) el.addEventListener('loadedmetadata', () => { el.currentTime = max - 2; }, { once: true });
    el.addEventListener('timeupdate', () => {
      if (first && !el.seeking) { if (el.currentTime > max + 2) el.currentTime = max; else max = Math.max(max, el.currentTime); }
      show(el.currentTime, el.duration);
    });
    el.addEventListener('seeking', () => { if (first && el.currentTime > max + 2) el.currentTime = max; });
    el.addEventListener('play', () => label('⏸️ توقف'));
    el.addEventListener('pause', () => label('▶️ أكمل'));
    el.addEventListener('ended', () => { if (R === r && (!first || max > el.duration - 4)) ended(); });
    el.addEventListener('error', () => { if (R === r && el.getAttribute('src')) document.getElementById('vlSay').textContent = navigator.onLine === false ? '⚠️ لا يوجد إنترنت.' : '⚠️ تعذّر تشغيل الفيديو في هذا الجهاز. أخبر المعيد.'; });
  }

  function youtube(v, r, first, get, set, show) {
    const ready = window.YT && window.YT.Player ? Promise.resolve() : new Promise((ok, no) => {
      const was = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (was) was(); ok(); };
      loadScriptOnce('https://www.youtube.com/iframe_api').catch(no);
      setTimeout(no, 15000);
    });
    ready.then(() => {
      if (R !== r || !document.getElementById('vlYt')) return;
      r.yt = new window.YT.Player('vlYt', {
        host: 'https://www.youtube-nocookie.com', videoId: v.vid, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, controls: first ? 0 : 1, disablekb: first ? 1 : 0, start: Math.max(0, Math.floor(get() - 2)) },
        events: { onStateChange: e => { if (R === r && e.data === 0) { if (!first || get() > r.yt.getDuration() - 4) ended(); else r.yt.seekTo(get(), true); } },
          onError: () => { const s = document.getElementById('vlSay'); if (s) s.textContent = '⚠️ لا يسمح صاحب المقطع بعرضه هنا، أو حُذف.'; } }
      });
      r.timer = setInterval(() => {
        if (!r.yt || !r.yt.getCurrentTime) return;
        const t = r.yt.getCurrentTime() || 0;
        if (first) { if (t > get() + 3) r.yt.seekTo(get(), true); else set(Math.max(get(), t)); }
        show(t, r.yt.getDuration());
      }, 500);
    }).catch(() => { const s = document.getElementById('vlSay'); if (R === r && s) s.textContent = '⚠️ تعذّر فتح يوتيوب، تأكد من الإنترنت.'; });
  }

  function ended() {
    const v = V(), n = list(v).length;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    const f = box().querySelector('video');
    if (f && f.webkitDisplayingFullscreen && f.webkitExitFullscreen) f.webkitExitFullscreen();
    halt();
    const again = !R.test && vres(v, R.me).w;
    if (!R.test && !again) {
      setRes(v, R.me, { w: serverNow() });
      if (!n) told('🎬 شاهد', v, 'شاهد الدرس كاملاً');
    }
    if (n && !again) return ask(0);
    paint(`${head('انتهى الدرس')}<div class="gold-card" style="text-align:center;"><p style="font-size:22px; font-weight:800; margin:0;">🌿 بارك الله فيك</p></div>${btn('VL.leave()', R.test ? 'رجوع' : 'رجوع إلى درسي', 'btn-primary big-btn')}`);
  }

  function told(t, v, body) { const s = stu(R.me); if (s) pushCall({ do: 'note', id: newMediaId('t'), to: ['teacher'], go: 'lessons', title: `${t} ${s.name}: ${v.title}`, body }); }

  /* ---------- The questions ---------- */
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  function ask(x) { // x: of the exam. What is asked is fixed at the beginning, even if the teacher edits meanwhile
    R.qs = list(V(), x).map(q => ({ ...q, ord: q.k === 'mc' ? mix(q.o.map((_, i) => i)) : q.k === 'tf' ? [0, 1] : [] }));
    R.i = 0; R.r = 0; R.vo = {}; R.pick = -1; R.shown = false; R.sound = '';
    if (!x) R.mode = 'qs';
    question();
  }

  function question() {
    const x = R.mode === 'exam', q = R.qs[R.i], n = R.qs.length;
    paint(`${head(x ? '📝 الاختبار' : '❓ أسئلة الدرس', `${x && R.till ? '<span class="badge badge-gold" id="vlClock" style="font-size:16px; margin-left:8px;"></span>' : ''}<span class="badge badge-muted" style="margin-left:8px;">${R.i + 1} من ${n}</span>`)}
      <div class="ln"><i style="width:${R.i / n * 100}%"></i></div>
      <div class="q">${esc(q.q)}</div>
      <div id="vlAns">${answers(q)}</div>`);
    tick();
  }

  function answers(q) {
    const x = R.mode === 'exam', last = R.i === R.qs.length - 1;
    if (q.k === 'vo') return `
      ${R.rec ? btn('VL.rec()', '⏹ أنهِ التسجيل', 'btn-danger big-btn') : btn('VL.rec()', R.sound ? '🎙️ أعد التسجيل' : '🎙️ سجّل جوابك', R.sound ? 'btn-soft big-btn' : 'btn-gold big-btn', R.busy ? 'disabled' : '')}
      ${R.rec ? '<p style="text-align:center; color:var(--danger); font-weight:700;">● يسجّل الآن</p>' : ''}
      ${R.sound && !R.rec ? `<audio controls src="${esc(R.sound)}" style="width:100%; height:48px; margin-top:10px;"></audio>${btn('VL.next()', R.busy ? '⏳ يُرسل جوابك...' : last ? 'أرسل جوابي، وأنهِ' : 'أرسل جوابي', 'btn-primary big-btn', R.busy ? 'disabled' : '')}` : ''}
      ${R.rec || R.sound ? '' : btn('VL.next(1)', 'تخطَّ هذا السؤال', 'btn-soft big-btn')}`;
    return q.ord.map(i => `<button type="button" class="op ${R.shown ? (i === q.a ? 'ok' : i === R.pick ? 'no' : '') : i === R.pick ? 'on' : ''}" aria-pressed="${i === R.pick}" ${R.shown ? 'disabled' : ''} onclick="VL.pick(${i})">${R.shown && i === q.a ? '✓ ' : R.shown && i === R.pick ? '✗ ' : ''}${esc(q.o[i])}</button>`).join('')
      + (R.shown ? `<p style="font-size:18px; font-weight:800; margin:6px 0;">${R.pick === q.a ? '🌿 أحسنت، جواب صحيح!' : `الصواب: ${esc(q.o[q.a])}`}</p>` : '')
      + btn('VL.next()', !x && !R.shown ? 'تأكيد الجواب' : last ? (x ? 'أنهِ الاختبار' : 'إنهاء') : 'التالي', 'btn-primary big-btn', R.pick < 0 ? 'disabled' : '');
  }
  const ansDraw = () => { const a = document.getElementById('vlAns'); if (a && R && R.qs && R.qs[R.i]) a.innerHTML = answers(R.qs[R.i]); };

  async function rec() {
    const r = R;
    if (r.rec) { try { r.rec.recorder.stop(); } catch (e) {} return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') return showToast('التسجيل لا يعمل في هذا الجهاز. تخطَّ السؤال وأخبر المعيد.');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return showToast('اسمح للتطبيق باستخدام الميكروفون.'); }
    if (R !== r || r.rec || !r.qs || r.qs[r.i].k !== 'vo') return stream.getTracks().forEach(t => t.stop());
    const i = r.i, mime = pickRecorderMime(), chunks = [], recorder = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : { audioBitsPerSecond: 48000 }), me = r.rec = { recorder };
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if (r.rec === me) r.rec = null;
      if (me.off || R !== r || r.i !== i) return;
      const f = new FileReader();
      f.onload = () => { if (f.result.length > 7e6) showToast('التسجيل طويل جداً، اجعله أقصر.'); else r.sound = f.result; ansDraw(); };
      f.readAsDataURL(new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' }));
    };
    recorder.start();
    ansDraw();
  }

  async function next(skip) {
    const r = R, q = r.qs[r.i];
    if (r.busy || r.rec) return;
    if (q.k === 'vo') {
      if (!skip && r.sound) {
        if (r.test) r.vo[q.id] = { a: '' };
        else {
          const id = newMediaId('va');
          r.busy = true; ansDraw();
          const ok = await putMedia(id, { dataUrl: r.sound, name: 'جواب الطالب', size: Math.round(r.sound.length * 0.75) });
          r.busy = false;
          if (R !== r || r.end) return ok && deleteMedia(id);
          if (!ok) { ansDraw(); return showToast('لم يُرسل صوتك؛ تأكد من الإنترنت ثم أعد الإرسال.'); }
          r.vo[q.id] = { a: id };
        }
      }
    } else {
      if (r.pick < 0) return;
      if (r.mode === 'qs' && !r.shown) { r.shown = true; return ansDraw(); }
      if (r.pick === q.a) r.r++;
    }
    r.i++; r.pick = -1; r.shown = false; r.sound = '';
    if (r.mode === 'exam' && !r.test) keep();
    if (r.i < r.qs.length) question(); else finish();
  }

  function wipeVoices(part) { voices(part).forEach(a => deleteMedia(a.a)); }

  function finish(late) {
    const v = V(), r = R, x = r.mode === 'exam', n = r.qs.length, vo = Object.keys(r.vo).length;
    halt();
    r.end = true;
    if (!r.test && find(r.v)) {
      const old = vres(v, r.me);
      if (x) {
        wipeVoices(old.ex);
        setRes(v, r.me, { ex: { g: r.g, r: r.r, n, at: serverNow(), vo: r.vo, late: !!late } });
        safeStorageSet(draft(), '');
      } else {
        wipeVoices(old.q);
        setRes(v, r.me, { q: { r: r.r, n, at: serverNow(), vo: r.vo, first: old.q ? old.q.first : r.r, tries: (old.q ? old.q.tries : 0) + 1 } });
      }
      told(x ? '📝 أنهى الاختبار' : '🎬 أجاب عن الأسئلة', v, `الصحيح ${r.r} من ${n}${vo ? '، وله جواب بصوته ينتظر حكمك' : ''}`);
    }
    const whole = r.r === n;
    paint(`${head(x ? 'انتهى الاختبار' : 'أتممت الأسئلة')}
      <div class="gold-card" style="text-align:center;">
        ${late ? '<p style="margin:0 0 8px; font-weight:700;">⏰ انتهى الوقت</p>' : ''}
        <p style="font-size:44px; line-height:1.2; font-weight:800; color:var(--emerald); margin:0;">${r.r} <span style="font-size:22px;">من ${n}</span></p>
        <p style="margin:8px 0 0; font-size:18px; font-weight:700;">${whole ? '🌟 ما شاء الله، أحسنت!' : vo ? '🎙️ وجوابك الصوتي يسمعه المعيد، ثم يضاف إلى درجتك.' : '🌿 بارك الله فيك.'}</p></div>
      ${!x && !whole ? btn(`VL.again()`, '↻ أعد الأسئلة', 'btn-gold big-btn') : ''}
      ${btn('VL.leave()', r.test ? 'رجوع' : x ? 'رجوع إلى الرئيسية' : 'رجوع إلى درسي', 'btn-primary big-btn')}`);
  }

  /* ---------- The exam ---------- */
  function keep() { safeStorageSet(draft(), JSON.stringify({ g: R.g, qs: R.qs, i: R.i, r: R.r, vo: R.vo })); }

  function exam() {
    const v = V(), r = vres(v, R.me), n = list(v, 1).length;
    if (!n) return leave();
    if (!R.test) {
      if (!examOpen(v, R.me)) { leave(); return showToast('أُغلق هذا الاختبار.'); }
      R.g = r.open;
      if (r.st && r.st.g === r.open) return begin();
    }
    paint(`${head('📝 ' + v.title)}<div class="gold-card"><p style="margin:0; font-size:19px; line-height:2; font-weight:700;">${nQs(n)}<br>${v.min ? `الوقت: ${nMin(v.min)}، ويبدأ عند الضغط على «ابدأ»` : 'بلا وقت محدد'}<br>مرة واحدة فقط، فاستعن بالله وتأنَّ</p></div>${btn('VL.begin()', 'ابدأ الاختبار', 'btn-gold big-btn')}`);
  }

  function begin() {
    const v = V(), old = vres(v, R.me).st;
    let at = serverNow();
    if (!R.test) { if (old && old.g === R.g) at = old.at; else setRes(v, R.me, { st: { g: R.g, at, min: Number(v.min) || 0 } }); }
    const min = old && old.g === R.g && !R.test ? Number(old.min) || 0 : Number(v.min) || 0;
    R.till = min ? at + min * 60000 : 0;
    ask(1);
    let d = null;
    try { d = JSON.parse(safeStorageGet(draft()) || 'null'); } catch (e) {}
    if (!R.test && d && d.g === R.g && d.i <= d.qs.length) { Object.assign(R, { qs: d.qs, i: d.i, r: d.r, vo: d.vo || {} }); } // he had left and came back
    else if (!R.test) keep();
    if (R.i >= R.qs.length || (R.till && serverNow() >= R.till)) return finish(R.i < R.qs.length);
    question();
    clearInterval(R.timer);
    R.timer = setInterval(tick, 1000);
  }

  function tick() {
    if (!R || R.mode !== 'exam' || R.end) return;
    if (!R.test && !examOpen(V(), R.me)) { leave(); return showToast('أغلق المعيد الاختبار.'); }
    if (!R.till) return;
    const left = Math.max(0, Math.ceil((R.till - serverNow()) / 1000)), c = document.getElementById('vlClock');
    if (c) { c.textContent = '⏱️ ' + clockText(left); if (left <= 30) c.style.color = 'var(--danger)'; }
    if (!left) { const q = R.qs[R.i]; if (q && q.k !== 'vo' && R.pick === q.a) R.r++; finish(true); }
  }

  /* =============== What the buttons call =============== */
  window.VL = {
    teacher, student, home, add, edit, save, file, run, leave, rec, next, begin, ended, films,
    busy: () => !!up || !!R,
    back: () => { home(); render(); window.scrollTo(0, 0); },
    gate: () => {
      const on = !state.videoOn, set = () => { state.videoOn = on; saveState(); render(); showToast(on ? 'ظهرت للطلاب ✓' : 'أُخفيت عن الطلاب'); };
      if (!on) return set();
      askConfirm('إظهارها للطلاب', 'تظهر دروس المشاهدة داخل «درسي» عند من اخترتهم، ويحل الاختبار مكان «درسي» عند من فتحته له. هل تريد إظهارها الآن؟', 'نعم، أظهرها', set);
    },
    set: (k, v) => { page.d[k] = v; render(); },
    type: (k, v) => { page.d[k] = v; },
    to: id => { const t = page.d.to, i = t.indexOf(id); if (i < 0) t.push(id); else t.splice(i, 1); render(); },
    more: () => send(),
    stopUp: () => askConfirm('إلغاء الرفع', 'هل تريد إلغاء رفع هذا الفيديو؟', 'نعم، ألغِه', () => { const u = up; up = null; if (u && u.begun) films({ do: 'drop', id: u.v.vid }); render(); }),
    drop: id => {
      const v = find(id);
      if (v) askConfirm('حذف الدرس', `هل تريد حذف «${v.title}» وفيديوه وأسئلته واختباره وأجوبة الطلاب عنه؟ وتبقى لهم نجومه.`, 'نعم، احذف', () => {
        unnote(v);
        if (v.src === 'app') films({ do: 'drop', id: v.vid });
        const rest = {};
        Object.keys(state.vres || {}).forEach(k => { if (k.indexOf(id + '|') === 0) { wipeVoices(state.vres[k].q); wipeVoices(state.vres[k].ex); } else rest[k] = state.vres[k]; });
        state.vres = rest;
        state.videos = all().filter(x => x.id !== id);
        saveState(); render(); showToast('حُذف الدرس');
      });
    },
    star: (id, key, d) => { const s = stu(id), n = Math.min(100, Math.max(0, (Number((s.lessonStars || {})[key]) || 0) + d)); s.lessonStars = { ...(s.lessonStars || {}), [key]: n }; saveState(); render(); },
    judge: (vid, id, part, q, ok) => { const v = find(vid), p = vres(v, id)[part]; setRes(v, id, { [part]: { ...p, vo: { ...p.vo, [q]: { ...p.vo[q], ok } } } }); render(); },
    qs: (id, x) => go({ k: 'qs', id, x, n: blankQ() }),
    kind: k => { const o = page.n; page.n = { ...o, k, a: 0 }; render(); },
    truth: a => { page.n.a = a; render(); },
    typeQ: (i, v) => { if (i < 0) page.n.q = v; else page.n.o[i] = v; },
    typeBulk: v => { page.bulk = v; },
    min: m => { const n = Math.min(300, Math.max(0, Math.floor(Number(normalizeDigits(String(m))) || 0))); find(page.id).min = n; saveState(); render(); },
    addQ,
    fix: i => { const q = list(find(page.id), page.x)[i], o = (q.o || []).slice(); if (q.k === 'mc' && q.a) o.unshift(o.splice(q.a, 1)[0]); page.n = { id: q.id, k: q.k, q: q.q, o: q.k === 'mc' ? o.concat(['', '', '', '']).slice(0, Math.max(4, o.length)) : ['', '', '', ''], a: q.k === 'tf' ? q.a : 0, at: i }; render(); document.getElementById('vlQ').focus(); },
    del: i => askConfirm('حذف السؤال', 'هل تريد حذف هذا السؤال؟', 'نعم، احذف', () => { page.n = blankQ(); putQs(l => l.splice(i, 1)); }),
    copy: () => { const v = find(page.id); putQs(l => list(v).forEach(q => l.push({ ...q, id: newMediaId('q') }))); },
    addBulk: () => {
      const got = parse(page.bulk || ''), good = got.filter(x => !x.bad), bad = got.filter(x => x.bad);
      if (!got.length) return showToast('ألصق الأسئلة أولاً.');
      page.bulk = bad.map(x => x.bad).join('\n');
      putQs(l => good.forEach(x => l.push({ id: newMediaId('q'), k: 'mc', q: x.q, o: x.o, a: 0 })));
      showToast(bad.length ? `أُضيف ${good.length}، وبقي في المربع ما يحتاج إلى إصلاح (${bad.length})` : `أُضيفت كلها (${good.length}) ✓`);
    },
    open: (vid, id) => {
      const v = find(vid), r = vres(v, id), s = stu(id);
      if (examOpen(v, id)) {
        const shut = () => { setRes(v, id, { open: 0 }); render(); showToast(`أُغلق الاختبار عن ${s.name}`); };
        return r.st && r.st.g === r.open ? askConfirm('إغلاق الاختبار', `بدأ ${s.name} الاختبار. هل تغلقه وتضيع أجوبته؟`, 'نعم، أغلقه', shut) : shut();
      }
      if (!state.videoOn) return showToast('الاختبارات مخفية عن الطلاب. اضغط «أظهرها للطلاب» أولاً.');
      openFor(v, id); render(); showToast(`ظهر الاختبار لـ${s.name} ✓`);
    },
    openAll: vid => {
      const v = find(vid), l = who(v).filter(s => !examOpen(v, s.id) && !vres(v, s.id).ex);
      if (!state.videoOn) return showToast('الاختبارات مخفية عن الطلاب. اضغط «أظهرها للطلاب» أولاً.');
      if (!l.length) return showToast('كلهم فُتح لهم أو اختُبروا.');
      askConfirm('فتح الاختبار', `هل تفتح الاختبار لهؤلاء: ${l.map(s => s.name).join('، ')}؟`, 'نعم، افتحه', () => { l.forEach(s => openFor(v, s.id)); render(); showToast('ظهر الاختبار لهم ✓'); });
    },
    test: (id, mode) => run(id, mode, true),
    again: () => ask(0),
    pick: i => { if (!R.shown) { R.pick = i; ansDraw(); } },
    play: () => { const f = document.getElementById('vlFilm'); if (f.paused) { const p = f.play(); if (p && p.catch) p.catch(() => {}); } else f.pause(); },
    rew: () => { const f = document.getElementById('vlFilm'); f.currentTime = Math.max(0, f.currentTime - 10); },
    full: () => { const f = document.getElementById('vlFilm'); if (f.requestFullscreen) f.requestFullscreen().catch(() => {}); else if (f.webkitEnterFullscreen) f.webkitEnterFullscreen(); }
  };
})();
