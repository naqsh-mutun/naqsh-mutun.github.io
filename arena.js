/* نقش — the live contest. Loaded only when the teacher opens it, or a student enters a game he was invited to.
   ES2018 at most (old iPads). Uses the app's own helpers from index.html.
   Data: <class>/game = { head, qs, live:{ p:{stu:{a}}, r:{stu:{q0:{c,ms}}}, s:{q0:ms} } }. It never touches stars, riyals or lessons.
   All phones follow one timetable counted from head.startAt (server time), so nobody has to lead the others. */
(function () {
  const REV = 6500;
  // What a student may choose to stand for him. No living creatures, by the teacher's condition
  const SIGNS = ['⭐', '🌙', '☀️', '⚡', '🔥', '🌊', '🏔️', '🌈', '💎', '👑', '🛡️', '🏆', '🔑', '🧭', '📖', '🖋️', '🚀', '✈️', '🚁', '🏎️', '🚂', '⛵', '🏰', '🏹', '⚽', '🏀', '🎯', '🎈', '⏳', '🔔', '💡', '⚓', '🌴', '🌹', '🌻', '🌵'];
  // people, faces, hands, animals, insects, and what is drawn like them; plants are allowed
  const ALIVE = /[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}\u{1F9A0}\u{1FAB0}-\u{1FAB3}\u{1FABC}-\u{1FAC5}\u{1FACE}\u{1FACF}\u{1FAE0}-\u{1FAF8}\u{1F54A}\u{1F577}\u{1F600}-\u{1F64F}\u{1F90C}-\u{1F93E}\u{1F970}-\u{1F97A}\u{1F9B4}-\u{1F9BF}\u{1F9B0}-\u{1F9B3}\u{1F9CC}-\u{1F9DF}\u{1F9E0}\u{1F9F8}\u{1F440}-\u{1F450}\u{1F463}-\u{1F487}\u{1F4AA}\u{1F47B}\u{1F916}\u{1F383}\u{1F385}\u{1F3C2}-\u{1F3C4}\u{1F3C7}\u{1F3CA}-\u{1F3CC}\u{1F574}\u{1F575}\u{1F57A}\u{1F590}\u{1F595}\u{1F596}\u{1F5E3}\u{1F6A3}\u{1F6B4}-\u{1F6B6}\u{1F6C0}\u{1F6CC}\u{1F31A}-\u{1F31E}\u{1F3FB}-\u{1F3FF}\u{26C4}\u{2603}\u{26F9}\u{26F7}\u{2639}\u{263A}\u{2620}\u{261D}\u{270A}-\u{270D}\u{1F38E}]/u;
  const plain = x => String(x).replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه').toLowerCase();
  const CREATURES = new Set(plain(`أسد أسود ليث ليوث سباع شبل أشبال ضرغام غضنفر هزبر قسورة نمر نمور فهد فهود ذئب ذئاب ذيب ذيابة ضبع ضباع ثعلب ثعالب حصين دب دببة باندا قرد قرود غوريلا شمبانزي فيل فيلة زرافة وحيدالقرن
    صقر صقور نسر نسور عقاب عقبان شاهين باز بازي طير طيور طائر عصفور عصافير حمامة حمام بلبل ببغاء غراب بومة بوم هدهد نعامة نعام طاووس بطة بط وزة إوزة ديك دجاجة دجاج كتكوت بطريق نورس لقلق حبارى خفاش
    حصان أحصنة خيل خيول فرس مهر جمل جمال ناقة نوق بعير إبل حاشي غزال غزلان ظبي وعل أيل قط قطة قطط هر هرة قطو كلب كلاب جرو أرنب أرانب فأر فأرة جربوع هامستر سنجاب قنفذ خروف خرفان نعجة غنم ماعز معزة تيس بقرة بقر ثور ثيران عجل حمار حمير بغل كنغر
    ثعبان ثعابين حية أفعى كوبرا أناكوندا تمساح تماسيح سحلية ضب ورل حرباء سلحفاة ضفدع ضفدعة سمك سمكة أسماك قرش حوت حيتان دلفين دلافين فقمة أخطبوط حبار سلطعون روبيان نجمالبحر
    نحلة نحل نملة نمل فراشة فراش عنكبوت عقرب عقارب جرادة جراد ذبابة ذباب بعوضة بعوض خنفساء صرصور دودة دود حشرة حشرات يعسوب دبور
    ديناصور ديناصورات تنين عنقاء وحش وحوش غول زومبي شبح جني جن عفريت شيطان مارد حيوان حيوانات إنسان بشر رجل امرأة ولد بنت طفل
    lion tiger wolf eagle falcon hawk horse camel cat dog fox bear shark whale dolphin dragon dinosaur snake monkey bird fish panda rabbit monster zombie`).split(/\s+/).filter(Boolean));

  function living(x) { // is there a living creature in this?
    if (ALIVE.test(x)) return true;
    return plain(x).split(/[^\u0621-\u064Aa-z]+/).some(w => w && [w, w.replace(/^(وال|بال|ال|يا)/, ''), w.replace(/^(وال|بال|ال)/, '').replace(/(ي|نا|كم|هم)$/, '')].some(y => CREATURES.has(y)));
  }
  const KINDS = {
    after: { v: 1, icon: '⛓️', name: 'ما البيت التالي؟', desc: 'يسمع بيتاً، ثم يختار بالسماع البيت الذي بعده.' },
    num: { v: 1, icon: '🔢', name: 'كم رقم البيت؟', desc: 'يسمع بيتاً، ويختار رقمه في المتن.' },
    poem: { v: 1, icon: '📚', name: 'من أي متن؟', desc: 'يسمع بيتاً، ويختار اسم المتن.' },
    half: { icon: '✍️', name: 'أكمل الشطر', desc: 'يظهر صدر البيت، ويختار عجزه.',
      how: 'اكتب كل بيت في سطر، وافصل بين الشطرين بثلاث نقاط.', eg: 'صدر البيت الأول ... عجز البيت الأول\nصدر البيت الثاني ... عجز البيت الثاني' },
    word: { icon: '🔎', name: 'الكلمة المفقودة', desc: 'بيت نقصت منه كلمة، ويختارها.',
      how: 'اكتب كل بيت في سطر، وضع الكلمة التي تريد إخفاءها بين قوسين.', eg: 'هنا بيت كامل فيه (كلمة) نخفيها\nوهنا بيت آخر نخفي منه (واحدة)' },
    next: { icon: '📜', name: 'البيت التالي مكتوباً', desc: 'يقرأ بيتاً، ويختار الذي بعده.',
      how: 'اكتب الأبيات متتالية، كل بيت في سطر. اترك سطراً فارغاً بين متن وآخر.', eg: 'البيت الأول\nالبيت الثاني\nالبيت الثالث\nالبيت الرابع' },
    order: { icon: '🧱', name: 'رتّب الكلمات', desc: 'كلمات مبعثرة يرتبها بلمسها.',
      how: 'اكتب كل شطر في سطر، من 3 كلمات إلى 9.', eg: 'شطر من أربع كلمات\nوشطر آخر في سطر جديد' },
    ask: { icon: '💬', name: 'سؤال وجواب', desc: 'أسئلة تكتبها أنت.',
      how: 'في كل سطر: السؤال = الجواب الصحيح / جواب خاطئ / جواب خاطئ', eg: 'من ناظم تحفة الأطفال؟ = الجمزوري / الشاطبي / ابن الجزري' }
  };
  const STYLE = `
  #arena { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 95; overflow-y: auto; -webkit-overflow-scrolling: touch; color: #fdf6e3; background: radial-gradient(circle at 50% 0, #1f5a47 0, #0f3328 55%, #081d17 100%); direction: rtl; }
  #arena .ar { position: relative; z-index: 2; max-width: 640px; min-height: 100%; margin: 0 auto; padding: calc(env(safe-area-inset-top, 0px) + 14px) 14px 26px; box-sizing: border-box; }
  #arena .ar-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  #arena .ar-top strong { font-size: 19px; color: #f3d58a; }
  #arena .ar-x { background: rgba(255,255,255,.12); color: #fff; border: 0; border-radius: 12px; padding: 9px 14px; font-size: 15px; }
  #arena .ar-box { background: rgba(255,255,255,.07); border: 1px solid rgba(243,213,138,.35); border-radius: 18px; padding: 14px; margin-bottom: 14px; }
  #arena h4 { margin: 0 0 9px; font-size: 16px; color: #f3d58a; }
  #arena .ar-nums { display: flex; flex-wrap: wrap; max-height: 230px; overflow: auto; margin: 0 -3px; }
  #arena .ar-nums button { width: 46px; min-height: 42px; margin: 3px; padding: 0; border-radius: 11px; border: 1.5px solid rgba(255,255,255,.28); background: rgba(255,255,255,.08); color: #fff; font-weight: 800; font-size: 16px; }
  #arena .ar-nums button.on { background: #f3d98a; border-color: #f3d98a; color: #3b2c07; }
  #arena .ar-chips > button { margin: 0 0 8px 8px; }
  #arena .ar-chip { background: rgba(255,255,255,.1); color: #fff; border: 1.5px solid rgba(255,255,255,.22); border-radius: 12px; padding: 9px 13px; font-size: 15.5px; font-weight: 700; }
  #arena .ar-chip.on { background: #e2b53c; color: #2b1f05; border-color: #e2b53c; }
  #arena .ar-kind { display: block; width: 100%; text-align: right; white-space: normal; margin: 0 0 8px; }
  #arena .ar-pair { display: flex; margin: 0 0 8px; }
  #arena .ar-pair .ar-kind { margin: 0; flex: 1; }
  #arena .ar-pair .ar-edit { margin-right: 8px; flex: none; min-width: 74px; }
  #arena .ar-packs { margin: 0 0 12px; padding: 10px 12px 2px; border-radius: 14px; background: rgba(0,0,0,.22); }
  #arena .ar-packs p, #arena .ar-pack p { margin: 0 0 8px; line-height: 1.7; }
  #arena .ar-kind:disabled { opacity: .5; }
  #arena textarea { width: 100%; min-height: 190px; box-sizing: border-box; border-radius: 14px; border: 2px solid #d9a02d; background: #fdf6e3; color: #2b1f05; font-size: 18px; line-height: 2; padding: 12px; }
  #arena .ar-prev { background: rgba(255,255,255,.08); border-radius: 12px; padding: 9px 12px; margin-bottom: 7px; line-height: 1.8; }
  #arena .ar-prev.bad { background: rgba(232,105,79,.3); }
  #arena .ar-hear { display: block; width: 100%; min-height: 76px; margin: 0 0 14px; border: 0; border-radius: 18px; font-size: 22px; font-weight: 800; color: #2b1f05; background: linear-gradient(180deg, #f7d77f, #d9a02d); }
  #arena .ar-hear.on, #arena .ar-mini.on { background: #5cc489; }
  #arena .ar-mini { flex: none; width: 92px; min-height: 60px; margin: 0 0 10px 8px; border: 0; border-radius: 16px; font-size: 17px; font-weight: 800; color: #2b1f05; background: #f0c75e; }
  #arena .ar-pick { display: flex; }
  #arena .ar-kind small { display: block; font-weight: 400; opacity: .85; margin-top: 2px; }
  #arena .ar-go { width: 100%; min-height: 58px; border: 0; border-radius: 16px; font-size: 20px; font-weight: 800; color: #2b1f05; background: linear-gradient(180deg, #f7d77f, #d9a02d); box-shadow: 0 5px 0 #9a6d15; }
  #arena .ar-go.shut { filter: grayscale(.8); opacity: .65; }
  #arena .ar-no { color: #ffd1a8; font-weight: 700; margin: 8px 0 0; line-height: 1.7; }
  #arena .ar-no:empty { display: none; }
  #arena .ar-in.bad { border-color: #ff8a70; box-shadow: 0 0 0 3px rgba(255,138,112,.35); }
  #arena .ar-in.shake { animation: arShake .4s; }
  @keyframes arShake { 25% { transform: translateX(7px); } 50% { transform: translateX(-7px); } 75% { transform: translateX(4px); } }
  #arena .ar-go:disabled { filter: grayscale(.8); opacity: .6; }
  #arena .ar-ghost { width: 100%; min-height: 46px; margin-top: 12px; border-radius: 14px; background: transparent; color: #fdf6e3; border: 1.5px solid rgba(255,255,255,.35); font-size: 16px; font-weight: 700; }
  #arena .ar-q { text-align: center; font-size: 26px; line-height: 1.9; font-weight: 700; padding: 18px 12px; background: #fdf6e3; color: #3a2b0c; border-radius: 18px; border: 2px solid #d9a02d; margin-bottom: 14px; overflow-wrap: anywhere; }
  #arena .ar-ask { text-align: center; font-size: 16px; color: #f3d58a; margin: 0 0 8px; font-weight: 700; }
  #arena .ar-opt { display: block; width: 100%; min-height: 60px; margin: 0 0 10px; padding: 10px 14px; border-radius: 16px; border: 2px solid rgba(255,255,255,.28); background: rgba(255,255,255,.12); color: #fff; font-size: 21px; line-height: 1.7; font-weight: 700; white-space: normal; }
  #arena .ar-opt.me { background: #e2b53c; color: #2b1f05; border-color: #fff3bf; }
  #arena .ar-opt:disabled { opacity: 1; }
  #arena .ar-opt.no:disabled { opacity: .45; }
  #arena .ar-words { text-align: center; }
  #arena .ar-words .ar-opt { display: inline-block; width: auto; min-height: 50px; margin: 5px; }
  #arena .ar-line { min-height: 62px; border: 2px dashed rgba(243,213,138,.6); border-radius: 16px; padding: 8px; margin-bottom: 10px; text-align: center; font-size: 23px; line-height: 1.8; font-weight: 700; }
  #arena .ar-time { height: 12px; border-radius: 9px; background: rgba(255,255,255,.15); overflow: hidden; margin-bottom: 14px; }
  #arena .ar-time i { display: block; height: 100%; width: 100%; border-radius: 9px; background: linear-gradient(90deg, #f7d77f, #5cc489); }
  #arena .ar-time.hot i { background: #e8694f; }
  #arena .ar-who { text-align: center; margin-top: 12px; }
  #arena .ar-who span { display: inline-block; margin: 3px 5px; padding: 5px 11px; border-radius: 20px; background: rgba(255,255,255,.1); font-size: 15px; opacity: .55; }
  #arena .ar-who span.did { opacity: 1; background: rgba(92,196,137,.4); }
  #arena .ar-lane { position: relative; height: 58px; margin-bottom: 8px; border-radius: 14px; background: linear-gradient(180deg, #d8b476, #c39a58); border: 1px solid rgba(0,0,0,.25); overflow: hidden; }
  #arena .ar-lane:after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 12px; background: repeating-linear-gradient(0deg, #fff 0 8px, #222 8px 16px); }
  #arena .ar-lane.mine { box-shadow: 0 0 0 3px #f7d77f; }
  #arena .ar-lane em { position: absolute; left: 20px; bottom: 1px; font-size: 13px; font-style: normal; font-weight: 800; color: #3a2b0c; z-index: 2; }
  #arena .ar-lane i { position: absolute; z-index: 3; top: 8px; right: 0; width: 118px; box-sizing: border-box; height: 40px; line-height: 38px; padding: 0 8px; border-radius: 22px; border: 1.5px solid #f7d77f; background: #14503d; color: #fff; text-align: center; font-size: 16px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-style: normal; transition: right 1.6s cubic-bezier(.3,.1,.2,1); }
  #arena .ar-lane i.run { animation: arRun .28s ease-in-out 6 alternate; }
  @keyframes arRun { from { transform: translateY(0) rotate(0); } to { transform: translateY(-5px) rotate(4deg); } }
  #arena .ar-res { text-align: center; font-size: 22px; font-weight: 800; margin-bottom: 10px; }
  #arena .ar-count { display: flex; align-items: center; justify-content: center; min-height: 60vh; font-size: 130px; font-weight: 800; color: #f7d77f; }
  #arena .ar-count span { animation: arPop .5s ease-out; }
  @keyframes arPop { from { transform: scale(2.2); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  #arena .ar-seat { display: inline-block; width: 92px; margin: 6px; padding: 9px 4px; text-align: center; border-radius: 16px; background: rgba(255,255,255,.08); vertical-align: top; }
  #arena .ar-seat i { display: block; font-size: 34px; line-height: 44px; font-style: normal; }
  #arena .ar-seat strong { overflow-wrap: anywhere; }
  #arena .ar-seat.in { background: rgba(92,196,137,.28); border: 1.5px solid #5cc489; animation: arPop .4s ease-out; }
  #arena .ar-seat.out i { filter: grayscale(1); opacity: .35; }
  #arena .ar-av { font-size: 30px; line-height: 1; background: rgba(255,255,255,.1); border: 2px solid transparent; border-radius: 14px; width: 54px; height: 54px; margin: 3px; padding: 0; color: #fff; }
  #arena .ar-av.on { border-color: #f7d77f; background: rgba(247,215,127,.25); }
  #arena input.ar-in { width: 100%; box-sizing: border-box; min-height: 52px; border-radius: 14px; border: 2px solid #d9a02d; background: #fdf6e3; color: #2b1f05; font-size: 19px; padding: 8px 14px; text-align: center; }
  #arena .ar-me { display: inline-block; max-width: 100%; padding: 10px 24px; border-radius: 30px; background: linear-gradient(180deg, #f7d77f, #d9a02d); color: #2b1f05; font-size: 24px; font-weight: 800; overflow-wrap: anywhere; }
  #arena .ar-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; margin-bottom: 8px; border-radius: 14px; background: rgba(10,25,40,.55); font-size: 18px; font-weight: 700; }
  #arena .ar-row.first { background: linear-gradient(180deg, #f7d77f, #d9a02d); color: #2b1f05; font-size: 22px; }
  #arena.fin { background: var(--sky); }
  #arena.fin .sky-fire, #arena.fin .scenery { position: fixed; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
  #arena.fin .ar { padding-bottom: 40px; }
  @media (prefers-reduced-motion: reduce) { #arena * { animation: none !important; transition: none !important; } }`;

  let G = null; // the game on the screen
  let setup = null; // what the teacher last chose
  const now = () => Date.now() + (G ? G.skew : 0);
  const url = path => rtdbBase() + '/hurras_alkanz/' + getClassKey() + '/game' + (path ? '/' + path : '') + '.json';
  const get = async path => { const r = await fetch(url(path) + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('get'); return r.json(); };
  const put = async (path, v, method) => { const r = await fetch(url(path), { method: method || 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }); if (!r.ok) throw new Error('put'); };
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
  const bare = x => String(x).replace(/[\u064B-\u0652\u0670\u0640،؛؟!.:«»()\[\]]/g, '').trim();
  const box = () => document.getElementById('arena');
  const nameOf = id => (G.names && G.names[id]) || (state.students.find(x => x.id === id) || {}).name || '';
  const clean = x => String(x || '').replace(/\s+/g, ' ').trim().slice(0, 16);

  function face(id) { // { s: symbol, w: the title he chose }; the teacher may take a title away
    const p = G.live.p[id] || {}, w = clean(p.w), sg = String(p.s || '').slice(0, 8);
    return { s: sg && !living(sg) ? sg : '', w: w && !living(w) && !(G.live.x || {})[id] ? w : '' };
  }
  const called = id => { const f = face(id); return `${f.s ? f.s + ' ' : ''}${esc(f.w || nameOf(id))}`; };
  const both = id => { const f = face(id); return called(id) + (f.w && G.host ? ` <small>(${esc(nameOf(id))})</small>` : ''); };

  function paint(html, cls) {
    let el = box();
    if (!el) {
      const st = document.createElement('style');
      st.id = 'arenaStyle';
      st.textContent = STYLE;
      if (!document.getElementById('arenaStyle')) document.head.appendChild(st);
      el = document.createElement('div');
      el.id = 'arena';
      el.setAttribute('data-noedit', '');
      document.body.appendChild(el);
    }
    el.className = cls || '';
    el.innerHTML = html;
    el.scrollTop = 0;
    arenaOn = true;
  }

  const topBar = (title, exit) => `<div class="ar-top"><strong>${title}</strong><button type="button" class="ar-x" onclick="${exit}">✕ خروج</button></div>`;

  function beep(list, vol) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext, c = chime.ctx || (chime.ctx = new AC());
      c.resume();
      list.forEach(([f, at, len]) => {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + len + 0.05);
      });
    } catch (e) {}
  }

  /* ---------- Spoken questions: from the sounds already cut into verses ---------- */
  function soundOf(t, n) { // the cut of this verse, from a voice the students may hear if there is one
    const list = recitationsOf(t).filter(r => r.kind !== 'yt' && r.audioId && n >= r.first && n <= r.first + r.b.length - 2), r = list.find(x => !x.hidden) || list[0];
    return r ? { id: r.audioId, s: r.b[n - r.first], e: r.b[n - r.first + 1] } : null;
  }

  function versesFor(ids, textId) { // textId: a whole poem; otherwise what all of them have memorized
    const out = [];
    state.texts.forEach(t => {
      if ((textId && t.id !== textId) || !recitationsOf(t.id).length) return;
      for (let n = 1; n <= Number(t.verses); n++) {
        if (!soundOf(t.id, n)) continue;
        if (!textId && !ids.every(id => {
          const s = state.students.find(x => x.id === id) || {}, c = (s.completedTexts || {})[t.id];
          return ((s.memorized || {})[t.id] || []).includes(n) || (c && c.doubled);
        })) continue;
        out.push({ t: t.id, n });
      }
    });
    return out;
  }

  const shortName = t => (getTextById(t) || {}).shortTitle || (getTextById(t) || {}).title || '';

  function spoken(kind, v, pool) { // every choice is from the verses he chose for the race, never from outside them
    const base = { k: kind, snd: soundOf(v.t, v.n), full: `${shortName(v.t)} — البيت ${v.n}`, tag: `${shortName(v.t)} ${v.n}` };
    if (kind === 'num') {
      const near = pool.filter(x => x.t === v.t && x.n !== v.n).map(x => x.n).sort((a, b) => Math.abs(a - v.n) - Math.abs(b - v.n));
      const o = shuffle(near.slice(0, 5)).slice(0, 3).concat(v.n).sort((a, b) => a - b);
      return o.length < 3 ? null : { ...base, q: shortName(v.t), o: o.map(n => 'البيت ' + n), a: o.indexOf(v.n) };
    }
    if (kind === 'poem') {
      const others = shuffle(state.texts.filter(t => t.id !== v.t).map(t => t.shortTitle || t.title)).slice(0, 3), o = shuffle(others.concat(shortName(v.t)));
      return o.length < 3 ? null : { ...base, q: '', o, a: o.indexOf(shortName(v.t)) };
    }
    if (!pool.some(x => x.t === v.t && x.n === v.n + 1)) return null;
    const near = list => shuffle(list.filter(x => x.t === v.t && x.n !== v.n && x.n !== v.n + 1).sort((a, b) => Math.abs(a.n - v.n) - Math.abs(b.n - v.n)).slice(0, 6));
    const wrong = near(pool).slice(0, 2);
    if (wrong.length < 2) return null;
    const o = shuffle(wrong.map(x => x.n).concat(v.n + 1));
    return { ...base, q: '', o: o.map((n, i) => ['الأول', 'الثاني', 'الثالث'][i]), os: o.map(n => soundOf(v.t, n)), a: o.indexOf(v.n + 1), full: `${shortName(v.t)} — بعد البيت ${v.n} يأتي البيت ${v.n + 1}` };
  }

  /* ---------- Written questions: only what the teacher himself has typed ---------- */
  // Every game has as many texts as he likes, each under the name of its poem. A text typed before they had names keeps its old place until he edits it.
  const OLD = 'نص سابق بلا اسم';
  function packs(k) {
    const old = String((state.arenaTexts || {})[k] || '').trim(), all = state.arenaPacks || {};
    return (old ? [{ id: 'old', k, title: OLD, v: old }] : []).concat(Object.keys(all).filter(id => all[id] && all[id].k === k).sort((a, b) => (all[a].at || 0) - (all[b].at || 0)).map(id => ({ ...all[id], id })));
  }
  const linesOf = v => String(v).split('\n').filter(x => x.trim());
  const cutOf = (k, title) => setup.cut[k + '|' + title] || (setup.cut[k + '|' + title] = { from: 0, to: 0, half: false });
  function chosen(k) { // the texts of the race, each with the lines he chose from it
    return packs(k).filter(x => !(setup && setup.off.has(x.title))).map(x => {
      const c = setup && setup.kind === k ? cutOf(k, x.title) : {};
      return c.from ? linesOf(x.v).slice(c.from - 1, c.to).join('\n') : x.v;
    });
  }
  const titlesFor = kind => Array.from(new Set(Object.keys(KINDS).filter(k => !KINDS[k].v && (kind === 'mix' || kind === k)).reduce((l, k) => l.concat(packs(k).map(x => x.title)), [])));

  function readLines(k, raw) { // [{ q, a, x, full } or { bad }]
    const out = [], lines = String(raw).split('\n').map(x => x.trim());
    lines.forEach((line, i) => {
      if (!line) return;
      if (k === 'half') {
        const h = line.split(/\s*(?:\.{2,}|…+|\*+|=|\||\t)\s*/).filter(Boolean);
        out.push(h.length === 2 ? { q: h[0], a: h[1], full: h.join(' ... ') } : { bad: line, why: 'افصل بين الشطرين بثلاث نقاط ...' });
      } else if (k === 'word') {
        const m = line.match(/^(.*?)[(\[{«]\s*([^)\]}»]+?)\s*[)\]}»](.*)$/);
        out.push(m && (m[1] + m[3]).trim() ? { q: (m[1] + ' ........ ' + m[3]).replace(/\s+/g, ' ').trim(), a: m[2], full: (m[1] + ' ' + m[2] + ' ' + m[3]).replace(/\s+/g, ' ').trim() } : { bad: line, why: 'ضع الكلمة المخفية بين قوسين' });
      } else if (k === 'next') {
        if (lines[i + 1]) out.push({ q: line, a: lines[i + 1], full: lines[i + 1] });
      } else if (k === 'order') {
        const w = line.split(/\s+/);
        out.push(w.length >= 3 && w.length <= 9 ? { q: '', a: w.join(' '), full: w.join(' ') } : { bad: line, why: 'من 3 كلمات إلى 9' });
      } else {
        const m = line.match(/^(.+?)\s*=\s*(.+)$/), c = m ? m[2].split(/\s*\/\s*/).filter(Boolean) : [];
        out.push(c.length ? { q: m[1], a: c[0], x: c.slice(1), full: c[0] } : { bad: line, why: 'السؤال = الجواب الصحيح / خطأ / خطأ' });
      }
    });
    return out;
  }

  function written(k, raws) { // ready questions; the wrong choices are the answers of the other lines, of the same poem first
    const good = (raws || chosen(k)).reduce((l, raw, p) => l.concat(readLines(k, raw).filter(x => !x.bad).map(x => ({ ...x, p }))), []), out = [];
    good.forEach(x => {
      const base = { k, p: x.p, q: x.q, full: x.full, tag: '«' + x.full.replace(/ \.\.\. /g, ' ').split(' ').slice(0, 4).join(' ') + '..»' };
      if (k === 'order') {
        const w = x.a.split(' ');
        let o = shuffle(w);
        for (let i = 0; i < 6 && o.join(' ') === x.a; i++) o = shuffle(w);
        return out.push({ ...base, o, a: x.a });
      }
      const seen = [bare(x.a)], list = [x.a];
      (x.x || []).concat(x.x && x.x.length ? [] : shuffle(good.filter(y => y !== x && bare(y.a) !== bare(x.q) && bare(y.q) !== bare(x.q))).sort((y, z) => (z.p === x.p) - (y.p === x.p)).map(y => y.a)).forEach(y => { if (list.length < 4 && !seen.includes(bare(y))) { seen.push(bare(y)); list.push(y); } });
      if (list.length < 2) return;
      const o = shuffle(list);
      out.push({ ...base, o, a: o.indexOf(x.a) });
    });
    return out;
  }

  function evenly(qs) { // each text takes its turn, so that a long one does not crowd out a short one
    const by = {}, out = [];
    shuffle(qs).forEach(q => { const p = q.p; delete q.p; (by[p] = by[p] || []).push(q); });
    const heaps = shuffle(Object.keys(by).map(p => by[p]));
    while (heaps.some(h => h.length)) heaps.forEach(h => { if (h.length) out.unshift(h.pop()); });
    return out;
  }

  // The verses of the race: what all have memorized, or a poem from one verse to another
  function raceVerses(o) {
    const wide = versesFor(Array.from(o.stu), o.text);
    return o.text && o.from ? wide.filter(v => v.n >= o.from && v.n <= o.to) : wide;
  }

  function ready(k, o) { // how many questions this game can offer now
    if (!KINDS[k].v) return written(k).length;
    const pool = raceVerses(o);
    return pool.filter(v => spoken(k, v, pool)).length;
  }

  function questions(o) {
    const pool = raceVerses(o), kinds = (o.kind === 'mix' ? Object.keys(KINDS) : [o.kind]);
    const heaps = kinds.map(k => KINDS[k].v ? shuffle(pool.map(v => spoken(k, v, pool)).filter(Boolean)) : evenly(written(k))).filter(h => h.length), out = [];
    for (let i = 0; out.length < o.count && heaps.some(h => h.length); i++) { const h = heaps[i % heaps.length]; if (h.length) out.push(h.pop()); }
    return out;
  }

  /* ---------- Playing a cut ---------- */
  const soundsOf = qs => Array.from(new Set(qs.reduce((l, q) => l.concat(q.snd ? [q.snd.id] : [], (q.os || []).map(x => x.id)), [])));

  async function prepare(g) { // the files are fetched while everybody is gathering
    const ids = soundsOf(g.qs);
    let ok = true;
    for (const id of ids) {
      if (G !== g) return false;
      if (g.snd[id]) continue;
      try {
        const d = await fetchAudio(id);
        const src = d && await openAudioSource(dataUrlToBlob(d));
        if (!src) throw new Error('media');
        if (G !== g) { src.destroy(); return false; }
        g.snd[id] = src;
      } catch (e) { ok = false; }
    }
    return ok;
  }

  function quiet() {
    if (!G) return;
    clearInterval(G.hear);
    Object.keys(G.snd).forEach(id => { try { G.snd[id].pause(); } catch (e) {} });
    const el = box();
    if (el) el.querySelectorAll('.on[data-hear]').forEach(b => b.classList.remove('on'));
  }

  function hear(c, key) {
    const g = G, src = g.snd[c.id];
    quiet();
    if (!src) { prepare(g).then(() => { if (G === g && g.snd[c.id]) hear(c, key); else showToast('لم يصل الصوت بعد، أعد اللمس.'); }); return; }
    src.seek(c.s);
    src.play();
    const el = box().querySelector(`[data-hear="${key}"]`), t0 = Date.now();
    if (el) el.classList.add('on');
    g.hear = setInterval(() => { if (G !== g) return; if (src.now() >= c.e - 0.04 || Date.now() - t0 > (c.e - c.s) * 1000 + 4000) quiet(); }, 40);
  }

  window.arenaHear = function (k) { // -1: the question itself
    const p = phase(), q = G.qs[p.i];
    if (!q) return;
    if (box().querySelector(`[data-hear="${k}"].on`)) return quiet();
    hear(k < 0 ? q.snd : q.os[k], k);
  };

  /* ---------- The teacher prepares ---------- */
  const blank = () => ({ stu: new Set(activeStudents().map(x => x.id)), kind: 'after', text: '', from: 0, to: 0, half: false, off: new Set(), cut: {}, count: 10, sec: 45 });

  window.arenaHost = async function () {
    paint('<div class="ar"><p style="text-align:center; padding-top:40vh;">⏳</p></div>');
    let g = null;
    try { g = await get(''); } catch (e) {}
    if (g && g.head && gameOpen(g.head)) {
      G = fresh(g, true);
      return begin();
    }
    if (!setup) setup = blank();
    G = null;
    drawSetup();
  };

  window.arenaSet = function (key, v, i) { // i: which written text, for its lines
    const cut = i === undefined ? setup : cutOf(setup.kind, titlesFor(setup.kind)[i]);
    if (key === 'all') { const all = activeStudents(), full = all.every(x => setup.stu.has(x.id)); setup.stu = new Set(full ? [] : all.map(x => x.id)); }
    else if (key === 'stu') { if (setup.stu.has(v)) setup.stu.delete(v); else setup.stu.add(v); }
    else if (key === 'pack') { const t = titlesFor(setup.kind)[v]; if (setup.off.has(t)) setup.off.delete(t); else setup.off.add(t); }
    else if (key === 'verse') { // the first touch is the beginning, the second is the end
      if (cut.half) { cut.to = Math.max(cut.from, v); cut.from = Math.min(cut.from, v); cut.half = false; }
      else { cut.from = cut.to = v; cut.half = true; }
    }
    else if (key === 'first') { const l = i === undefined ? versesFor([], setup.text).map(x => x.n) : [1, v]; cut.half = false; cut.from = v ? l[0] : 0; cut.to = v ? l[Math.min(v, l.length) - 1] : 0; }
    else setup[key] = v;
    if (key === 'text') { setup.from = setup.to = 0; setup.half = false; }
    if (key === 'kind') setup.sec = v === 'after' || v === 'mix' ? 45 : KINDS[v].v ? 20 : v === 'order' ? 30 : 20;
    const top = box().scrollTop;
    drawSetup();
    box().scrollTop = top;
  };

  const NOUN = { verse: ['بيت واحد', 'بيتان', 'أبيات', 'بيتاً', 'البيت', 'المتن كله', 'كم بيتاً يتسابقون عليها؟', 'أول بيت، ثم آخر بيت'],
    order: ['شطر واحد', 'شطران', 'أشطر', 'شطراً', 'الشطر', 'النص كله', 'كم شطراً يتسابقون عليها؟', 'أول شطر، ثم آخر شطر'],
    ask: ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالاً', 'السؤال', 'النص كله', 'كم سؤالاً يتسابقون عليها؟', 'أول سؤال، ثم آخر سؤال'] };

  function rangeBox(l, cut, w, title, i) { // from which number to which
    const on = n => !cut.from || (n >= cut.from && n <= cut.to), n = l.filter(on).length, at = i === undefined ? '' : ', ' + i;
    const say = k => k === 1 ? w[0] : k === 2 ? w[1] : k < 11 ? k + ' ' + w[2] : k + ' ' + w[3];
    const quick = (v, label, yes) => `<button type="button" class="ar-chip ${yes ? 'on' : ''}" aria-pressed="${yes}" onclick="arenaSet('first', ${v}${at})">${label}</button>`;
    return `<h4 style="margin-top:8px;">${title}</h4>
      <div class="ar-chips">${quick(0, `${at ? 'الكل' : 'كل المتن'} (${l.length})`, !cut.from)}${[5, 10, 15, 20].filter(k => k < l.length).map(k => quick(k, `أول ${k}`, !cut.half && cut.from === l[0] && cut.to === l[k - 1])).join('')}</div>
      <p style="margin:0 0 8px; line-height:1.8;">${cut.half ? `البداية: ${w[4]} ${cut.from}. المس الآن الأخير.` : `أو المس ${w[7]}:`}</p>
      <div class="ar-nums">${l.map(k => `<button type="button" class="${on(k) ? 'on' : ''}" aria-pressed="${on(k)}" aria-label="${w[4]} ${k}" onclick="arenaSet('verse', ${k}${at})">${k}</button>`).join('')}</div>
      <p class="ar-range" ${at ? '' : 'id="arRange"'} style="margin:8px 0; font-weight:700;">${cut.from ? `من ${w[4]} ${cut.from} إلى ${cut.to} — ${say(n)}` : `${w[5]} — ${say(n)}`}</p>`;
  }

  function verseRange() { // of the poem chosen for the voice games
    return !setup.text ? '<p style="margin:4px 0 0; line-height:1.8;">👆 المس اسم المتن لتختار أبياته وعددها.</p>' : rangeBox(versesFor([], setup.text).map(x => x.n), setup, NOUN.verse, NOUN.verse[6]);
  }

  function packRanges(k) { // of every written text he chose
    const l = titlesFor(k), all = packs(k);
    return l.map((t, i) => setup.off.has(t) ? '' : rangeBox(linesOf(all.find(x => x.title === t).v).map((x, j) => j + 1), cutOf(k, t), NOUN[k] || NOUN.verse, `📖 ${esc(t)}: ${(NOUN[k] || NOUN.verse)[6]}`, i)).join('');
  }

  function packChips(k) { // which of his texts they race on: one, two or all of them
    const l = titlesFor(k);
    return !l.length ? '' : `<div class="ar-packs"><p>${l.length > 1 ? 'المس النصوص التي تريدها، نصاً أو أكثر:' : 'النص:'}</p><div class="ar-chips">${l.map((t, i) => { const on = !setup.off.has(t); return `<button type="button" class="ar-chip ${on ? 'on' : ''}" aria-pressed="${on}" onclick="arenaSet('pack', ${i})">${on ? '✓ ' : ''}${esc(t)}</button>`; }).join('')}</div>${k === 'mix' ? '' : packRanges(k)}</div>`;
  }

  function drawSetup() {
    const ids = Array.from(setup.stu), chip = (key, v, label) => `<button type="button" class="ar-chip ${setup[key] === v ? 'on' : ''}" aria-pressed="${setup[key] === v}" onclick="arenaSet('${key}', ${typeof v === 'number' ? v : `'${v}'`})">${label}</button>`;
    const kindBtn = (k, small) => `<button type="button" class="ar-chip ar-kind ${setup.kind === k ? 'on' : ''}" aria-pressed="${setup.kind === k}" onclick="arenaSet('kind', '${k}')">${KINDS[k].icon} ${KINDS[k].name}<small>${small || KINDS[k].desc}</small></button>`;
    const texts = state.texts.filter(t => versesFor([], t.id).length >= 4), voice = setup.kind === 'mix' || KINDS[setup.kind].v;
    const have = setup.kind === 'mix' ? Object.keys(KINDS).reduce((n, k) => n + ready(k, setup), 0) : ready(setup.kind, setup), can = ids.length && have >= 3;
    paint(`<div class="ar">
      ${topBar('🏁 مسابقة بين الطلاب', 'arenaClose()')}
      <p style="margin:0 0 12px; line-height:1.8; font-size:15px;">لا يعلم الطلاب بشيء حتى تضغط «ادعُهم إلى اللعبة». ولا تغيّر اللعبة نجومهم ولا أرصدتهم ولا دروسهم.</p>
      <div class="ar-box"><h4>من يشارك؟</h4><div class="ar-chips" style="margin-bottom:8px;">${(full => `<button type="button" class="ar-chip ${full ? 'on' : ''}" id="arAll" aria-pressed="${full}" onclick="arenaSet('all')">${full ? '✓ ' : ''}الكل</button>`)(activeStudents().every(x => setup.stu.has(x.id)))}</div><div class="ar-chips">${activeStudents().map(x => `<button type="button" class="ar-chip ${setup.stu.has(x.id) ? 'on' : ''}" aria-pressed="${setup.stu.has(x.id)}" onclick="arenaSet('stu', '${x.id}')">${setup.stu.has(x.id) ? '✓ ' : ''}${esc(x.name)} <small>(${getStudentStats(x).totalVerses}★)</small></button>`).join('')}</div></div>
      <div class="ar-box"><h4>🔊 تحديات صوتية</h4>${Object.keys(KINDS).filter(k => KINDS[k].v).map(k => kindBtn(k)).join('')}</div>
      <div class="ar-box"><h4>✍️ تحديات مكتوبة، بنصوصك أنت</h4>
        ${Object.keys(KINDS).filter(k => !KINDS[k].v).map(k => { const l = packs(k), n = written(k, l.map(x => x.v)).length, now = setup.kind === k; return `<div class="ar-pair">${n >= 3 ? kindBtn(k, `${KINDS[k].desc} (${l.length > 1 ? `النصوص: ${l.length}، ` : ''}الأسئلة: ${now ? written(k).length : n})`) : `<button type="button" class="ar-chip ar-kind" disabled>${KINDS[k].icon} ${KINDS[k].name}<small>${n ? 'أضف 3 أسئلة على الأقل' : 'فارغة، تنتظر نصوصك'}</small></button>`}<button type="button" class="ar-chip ar-edit" onclick="arenaTexts('${k}')">✏️ ${l.length ? 'النصوص' : 'أضف'}</button></div>${now ? packChips(k) : ''}`; }).join('')}
      </div>
      <div class="ar-box"><h4>🎲 منوّعة</h4><button type="button" class="ar-chip ar-kind ${setup.kind === 'mix' ? 'on' : ''}" aria-pressed="${setup.kind === 'mix'}" onclick="arenaSet('kind', 'mix')">من كل الألعاب الجاهزة<small>الصوتية، وما أضفت نصوصه من المكتوبة.</small></button>${setup.kind === 'mix' ? packChips('mix') : ''}</div>
      ${voice ? `<div class="ar-box"><h4>أبيات التحدي الصوتي</h4><div class="ar-chips">
        ${chip('text', '', `ما حفظوه جميعاً (${versesFor(ids, '').length})`)}${texts.map(t => chip('text', t.id, esc(t.shortTitle || t.title))).join('')}</div>
        ${verseRange()}
        ${texts.length ? '' : '<p style="margin:4px 0 0; line-height:1.8;">لا يوجد صوت مقسّم بعد. قسّم صوتاً من «الدروس الصوتية».</p>'}</div>` : ''}
      ${ids.length && have < 3 ? `<p style="margin:0 0 12px; color:#ffd1a8; line-height:1.8;">${voice ? 'لا تكفي الأبيات لهذه اللعبة.' : 'لا تكفي الأسئلة لهذه اللعبة.'} ${!voice ? 'زد العدد، أو اختر نصاً آخر معه.' : setup.text && setup.from && voice ? 'زد عدد الأبيات، أو اختر لعبة أخرى.' : 'قلّل المشاركين، أو اختر متناً، أو لعبة أخرى.'}</p>` : ''}
      <div class="ar-box"><h4>عدد الأسئلة</h4><div class="ar-chips">${[5, 10, 15].map(x => chip('count', x, x)).join('')}</div>
        <h4 style="margin-top:8px;">مهلة السؤال</h4><div class="ar-chips">${[10, 20, 30, 45, 60].map(x => chip('sec', x, x + ' ث')).join('')}</div></div>
      <button type="button" class="ar-go" ${can ? '' : 'disabled'} onclick="arenaInvite()">${ids.length ? '📨 ادعُهم إلى اللعبة' : 'اختر من يشارك'}</button>
      <button type="button" class="ar-ghost" ${have >= 3 ? '' : 'disabled style="opacity:.5;"'} onclick="arenaDemo()">👁️ جرّبها وحدك، ولا يعلم أحد</button>
    </div>`);
  }

  /* The teacher types the texts of a written game, each poem alone */
  window.arenaTexts = function (k) {
    const g = KINDS[k], l = packs(k);
    if (!l.length) return arenaEdit(k);
    paint(`<div class="ar">
      <div class="ar-top"><strong>${g.icon} نصوص «${g.name}»</strong><button type="button" class="ar-x" onclick="arenaSetup()">رجوع</button></div>
      ${l.map(x => `<div class="ar-box ar-pack"><h4>📖 ${esc(x.title)}</h4><p>الأسئلة: ${written(k, [x.v]).length}</p>
        <button type="button" class="ar-chip" onclick="arenaEdit('${k}', '${x.id}')">✏️ تعديل</button> <button type="button" class="ar-chip" onclick="arenaDrop('${k}', '${x.id}')">🗑️ حذف</button></div>`).join('')}
      <button type="button" class="ar-go" onclick="arenaEdit('${k}')">➕ أضف نص متن آخر</button>
    </div>`);
  };
  window.arenaSetup = () => drawSetup();

  let editing = null; // { k, id, title, v } as it was when he opened it
  window.arenaEdit = function (k, id) {
    const g = KINDS[k], x = packs(k).find(y => y.id === id);
    editing = { k, id: x ? id : '', title: x && id !== 'old' ? x.title : '', v: x ? x.v : '' };
    paint(`<div class="ar">
      <div class="ar-top"><strong>${g.icon} نص لـ«${g.name}»</strong><button type="button" class="ar-x" onclick="arenaEditDone('${k}', false)">رجوع</button></div>
      <h4>اسم المتن</h4>
      <div class="ar-chips">${state.texts.map((t, i) => `<button type="button" class="ar-chip" onclick="arenaName(${i})">${esc(t.shortTitle || t.title)}</button>`).join('')}</div>
      <input id="arName" class="ar-in" maxlength="40" aria-label="اسم المتن" placeholder="المس اسماً، أو اكتب غيره" value="${esc(editing.title)}" />
      <h4 style="margin-top:14px;">النص</h4>
      <p style="margin:0 0 10px; line-height:1.9; font-size:16px;">${g.how.replace(' اترك سطراً فارغاً بين متن وآخر.', '')}</p>
      <textarea id="arText" class="book-font" aria-label="نصوص ${g.name}" placeholder="${esc(g.eg)}" oninput="arenaPreview('${k}')">${'\n' + esc(editing.v)}</textarea>
      <button type="button" class="ar-go" style="margin:12px 0;" onclick="arenaEditDone('${k}', true)">💾 حفظ</button>
      <div id="arPrev"></div>
    </div>`);
    arenaPreview(k);
  };
  window.arenaName = function (i) { const t = state.texts[i]; document.getElementById('arName').value = t.shortTitle || t.title; };

  window.arenaPreview = function (k) {
    const raw = document.getElementById('arText').value, all = readLines(k, raw), n = written(k, [raw]).length;
    document.getElementById('arPrev').innerHTML = !raw.trim() ? '' : `<h4>${n >= 3 ? `✓ جاهزة، عدد الأسئلة: ${n}` : `${n} من 3 أسئلة على الأقل`}${all.some(x => x.bad) ? `<br>⚠️ أسطر فيها خطأ: ${all.filter(x => x.bad).length}، لن تدخل اللعبة حتى تصلحها.` : ''}</h4>` + all.map(x => x.bad
      ? `<div class="ar-prev bad">⚠️ ${esc(x.bad)}<br><small>${x.why}</small></div>`
      : `<div class="ar-prev book-font">${k === 'order' ? '' : esc(x.q) + '<br>'}<span style="color:#8ff0b5;">✓ ${esc(x.a)}</span>${x.x && x.x.length ? `<br><small>✗ ${x.x.map(esc).join('، ')}</small>` : ''}</div>`).join('');
  };

  function dropPack(k, id) {
    if (id === 'old') state.arenaTexts = { ...(state.arenaTexts || {}), [k]: '' };
    else { state.arenaPacks = { ...(state.arenaPacks || {}) }; delete state.arenaPacks[id]; }
  }

  window.arenaEditDone = function (k, save, sure) {
    const v = document.getElementById('arText').value.trim(), title = document.getElementById('arName').value.trim().replace(/\s+/g, ' '), e = editing;
    const leave = () => packs(k).length ? arenaTexts(k) : drawSetup();
    if (!save) {
      if ((v !== e.v.trim() || title !== e.title) && !sure) return askConfirm('الرجوع دون حفظ', 'لم تحفظ ما كتبته. هل تريد الرجوع دون حفظه؟', 'نعم، ارجع', () => arenaEditDone(k, false, true));
      return leave();
    }
    if (!v) return showToast('اكتب النص أولاً.');
    if (!title) { showToast('اختر اسم المتن أو اكتبه.'); return document.getElementById('arName').focus(); }
    if (packs(k).some(x => x.id !== e.id && x.title === title)) return showToast(`«${title}» له نص في هذه اللعبة. عدّله، أو اكتب اسماً آخر.`);
    const id = e.id && e.id !== 'old' ? e.id : newMediaId('p'), was = (state.arenaPacks || {})[id];
    if (e.id === 'old') dropPack(k, 'old');
    state.arenaPacks = { ...(state.arenaPacks || {}), [id]: { k, title, v, at: was && was.at || Date.now() } };
    if (setup) setup.off.delete(title);
    if (setup && v !== e.v) delete setup.cut[k + '|' + title]; // its lines have changed
    saveState();
    showToast('حُفظ النص ✓');
    leave();
  };

  window.arenaDrop = function (k, id) {
    const x = packs(k).find(y => y.id === id);
    if (x) askConfirm('حذف النص', `هل تريد حذف نص «${x.title}» من لعبة «${KINDS[k].name}»؟`, 'نعم، احذف', () => { dropPack(k, id); saveState(); showToast('حُذف النص'); if (packs(k).length) arenaTexts(k); else drawSetup(); });
  };

  const headOf = (qs, st) => ({ id: newMediaId('g'), to: Array.from(setup.stu), st, at: 0, n: qs.length, sec: setup.sec, kind: setup.kind });

  window.arenaInvite = async function () {
    const qs = questions(setup);
    if (qs.length < 3) return showToast('لا تكفي الأسئلة لهذه اللعبة.');
    const g = { head: headOf(qs, 'lobby'), qs };
    G = fresh(g, true);
    await clock();
    g.head.at = now();
    try { await put('', g); } catch (e) { G = null; return showToast('تعذّرت الدعوة، تأكد من اتصال الإنترنت.'); }
    pushCall({ do: 'note', id: g.head.id, to: g.head.to, ttl: 900, go: 'home', title: '🏁 دعاك المعيد إلى لعبة', body: 'افتح نقش وادخل الآن.' });
    if (qs.length < setup.count) showToast(`عدد الأسئلة ${qs.length}، بحسب المتاح.`);
    begin();
  };

  // The teacher alone, with two imagined students: nothing is sent anywhere
  window.arenaDemo = async function () {
    const qs = questions({ ...setup, count: Math.min(5, setup.count) });
    if (qs.length < 3) return showToast('لا تكفي الأسئلة لهذه اللعبة.');
    me = { s: '⭐', w: '' };
    window.arenaTry = async () => {
      me.s = living(me.s) ? '' : me.s;
      me.w = living(me.w) ? '' : clean(me.w);
      const g = G = fresh({ head: { ...headOf(qs, 'run'), to: ['me', 'b1', 'b2'] }, qs, live: { p: { me: { ...me }, b1: { s: '🚀', w: '' }, b2: { s: '', w: '' } }, r: {}, s: {} } }, false);
      Object.assign(g, { demo: true, me: 'me', skew: 0, names: { me: 'أنت', b1: 'طالب أول', b2: 'طالب ثانٍ' } });
      paint(`<div class="ar">${topBar('تجربة', 'arenaClose()')}<p style="text-align:center; padding-top:35vh;">⏳ جارٍ تجهيز الصوت...</p></div>`);
      if (!await prepare(g) && G === g) showToast('تعذّر تجهيز بعض الأصوات.');
      if (G !== g) return;
      g.head.startAt = Date.now() + 3600;
      begin();
    };
    drawDoor('arenaTry()', 'أنت');
  };

  /* ---------- The student enters ---------- */
  let me = { s: '', w: '' }, door = 0; // what he chooses at the door
  const meKey = () => 'naqsh_game_me_' + (session.studentId || 'teacher');

  window.arenaEnter = async function () {
    paint('<div class="ar"><p style="text-align:center; padding-top:40vh;">⏳</p></div>');
    try {
      const g = await get('');
      if (!g || !g.head || !gameOpen(g.head) || !g.head.to.includes(session.studentId)) throw new Error('over');
      const p = ((g.live || {}).p || {})[session.studentId];
      me = { s: '', w: '' };
      try { me = { ...me, ...JSON.parse(safeStorageGet(meKey()) || '{}') }; } catch (e) {}
      if (p) { me = { s: p.s || '', w: p.w || '' }; return await enter(); } // he was in it already
      if (g.head.st === 'run') return await enter();
      drawDoor('arenaGo()', (state.students.find(x => x.id === session.studentId) || {}).name || '');
      clearInterval(door);
      door = setInterval(async () => { // the race may begin, or be called off, while he is choosing
        try {
          const h = await get('head');
          if (!document.getElementById('arDoor')) return clearInterval(door);
          if (!h) { arenaClose(); showToast('أنهى المعيد اللعبة. بارك الله فيك.'); } else if (h.st === 'run' && !held) { if (doorNow()) arenaGo(); else { held = true; doorNow(); } }
        } catch (e) {}
      }, 2000);
    } catch (e) { failed(e); }
  };

  function failed(e) {
    arenaClose();
    showToast(e.message === 'over' ? 'انتهت اللعبة.' : 'تعذّر الدخول، تأكد من اتصال الإنترنت.');
  }

  async function enter() {
    clearInterval(door);
    const g = await get('');
    if (!g || !g.head || !gameOpen(g.head)) throw new Error('over');
    G = fresh(g, false);
    G.me = session.studentId;
    await clock();
    await seat();
    begin();
  }

  let held = false; // the race has begun while his choice is not allowed: he enters by the button once he changes it

  function drawDoor(go, name) {
    held = false;
    paint(`<div class="ar" id="arDoor" data-name="${esc(name)}" data-go="${go}">
      ${topBar('قبل الدخول', 'arenaClose()')}
      <div style="text-align:center; margin:6px 0 16px;"><p class="ar-ask">هكذا يراك المتسابقون</p><span class="ar-me"></span></div>
      <div class="ar-box" style="text-align:center;"><h4>اختر رمزاً لك (اختياري)</h4>
        <div id="arSigns">${['', ...SIGNS].map(x => `<button type="button" class="ar-av" data-s="${x}" aria-label="${x || 'بلا رمز'}" onclick="arenaSign('${x}')">${x || '<small style="font-size:14px;">بلا</small>'}</button>`).join('')}</div>
        <p style="margin:10px 0 6px; font-size:15px;">أو ضع رمزاً من لوحة المفاتيح:</p>
        <input class="ar-in" id="arOwn" maxlength="8" autocomplete="off" aria-label="رمز من عندك" placeholder="" oninput="arenaSign(this.value, true)" />
        <p class="ar-no" id="arNoS" role="alert"></p></div>
      <div class="ar-box" style="text-align:center;"><h4>لقبك في اللعبة (اختياري)</h4>
        <input class="ar-in" id="arNick" maxlength="16" autocomplete="off" aria-label="لقبك في اللعبة" placeholder="اتركه فارغاً ليظهر اسمك" value="${esc(me.w)}" oninput="arenaNick(this.value)" />
        <p class="ar-no" id="arNoN" role="alert"></p></div>
      <p id="arNo" role="alert" style="text-align:center; color:#ffd1a8; font-weight:700; min-height:26px; margin:0 0 8px;"></p>
      <button type="button" class="ar-go" id="arIn" onclick="arenaPass()">ادخل اللعبة</button>
    </div>`);
    const own = document.getElementById('arOwn');
    own.placeholder = 'مثل: 🎨';
    if (me.s && !SIGNS.includes(me.s)) own.value = me.s;
    doorNow();
  }

  function doorNow() {
    const el = document.getElementById('arDoor'), badSign = living(me.s), badNick = living(me.w), text = /[\u0621-\u064Aa-z0-9]/i.test(me.s);
    if (!el) return false;
    el.querySelectorAll('.ar-av').forEach(b => { b.classList.toggle('on', b.dataset.s === me.s); b.setAttribute('aria-pressed', String(b.dataset.s === me.s)); });
    const s = badSign || text ? '' : me.s, w = badNick ? '' : clean(me.w);
    el.querySelector('.ar-me').textContent = (s ? s + ' ' : '') + (w || el.dataset.name);
    const ok = !badSign && !badNick && !text, put = (id, t) => { document.getElementById(id).textContent = t; };
    put('arNoS', badSign ? '⛔ هذا الرمز ممنوع، لأننا لا نختار المخلوقات الحية. غيّره لتدخل.' : text ? '⛔ الرمز صورة صغيرة لا كلام. امسحه، واكتب الكلام في خانة اللقب.' : '');
    put('arNoN', badNick ? '⛔ هذا اللقب ممنوع، لأننا لا نختار المخلوقات الحية. غيّره لتدخل.' : '');
    put('arNo', !held ? '' : ok ? '🏁 بدأت المسابقة! ادخل الآن.' : '🏁 بدأت المسابقة! غيّر الممنوع لتدخل.');
    document.getElementById('arOwn').classList.toggle('bad', badSign || text);
    document.getElementById('arNick').classList.toggle('bad', badNick);
    const go = document.getElementById('arIn');
    go.classList.toggle('shut', !ok);
    go.textContent = ok ? 'ادخل اللعبة' : '🔒 غيّر الممنوع أولاً';
    return ok;
  }

  window.arenaSign = function (x, own) {
    me.s = String(x).trim();
    if (!own) document.getElementById('arOwn').value = '';
    doorNow();
  };
  window.arenaNick = function (x) { me.w = x; doorNow(); };

  // Nobody passes with something that is not allowed: he is taken to it, and stays here until he changes it
  window.arenaPass = function () {
    const el = document.getElementById('arDoor');
    if (!el) return;
    if (doorNow()) return window[el.dataset.go.replace('()', '')]();
    const bad = el.querySelector('.ar-in.bad');
    bad.scrollIntoView({ block: 'center' });
    bad.classList.remove('shake');
    void bad.offsetWidth;
    bad.classList.add('shake');
    try { bad.focus({ preventScroll: true }); } catch (e) {}
  };

  function doorDone() { // what is not allowed simply does not go in
    if (living(me.s) || /[\u0621-\u064Aa-z0-9]/i.test(me.s)) me.s = '';
    me.w = living(me.w) ? '' : clean(me.w);
    safeStorageSet(meKey(), JSON.stringify(me));
  }

  window.arenaGo = async function () {
    clearInterval(door);
    doorDone();
    paint('<div class="ar"><p style="text-align:center; padding-top:40vh;">⏳ جارٍ الدخول...</p></div>');
    try { await enter(); } catch (e) { failed(e); }
  };

  async function seat() {
    const g = G;
    g.live.p[g.me] = { s: me.s, w: me.w, ok: g.heard ? 1 : 0 };
    await put('live/p/' + g.me, g.live.p[g.me]);
  }

  // The teacher takes away a title he does not like
  window.arenaUnname = function (id) {
    const g = G;
    put('live/x/' + id, 1).then(() => { if (G !== g) return; g.live.x = { ...(g.live.x || {}), [id]: 1 }; g.shown = ''; step(); }).catch(() => showToast('تعذّر الحذف، تأكد من اتصال الإنترنت.'));
  };

  /* ---------- The game itself ---------- */
  function fresh(g, host) {
    const l = g.live || {};
    return { head: g.head, qs: g.qs || [], live: { p: l.p || {}, r: l.r || {}, s: l.s || {}, x: l.x || {} }, host, me: '', skew: clockSkew, shown: '', mine: {}, order: [], cut: {}, snd: {}, busy: false, last: 0, timer: 0 };
  }

  async function clock() { // the best of three: how far this phone is from the server, to a fraction of a second
    const g = G;
    let best = 1e9;
    for (let i = 0; i < 3; i++) try {
      const path = presenceUrl('t_' + (g.me || 'host')), t0 = Date.now();
      await fetch(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{".sv":"timestamp"}' });
      const t1 = Date.now(), t = Number(await (await fetch(path + '?t=' + t1, { cache: 'no-store' })).json());
      if (t && t1 - t0 < best) { best = t1 - t0; g.skew = t - (t0 + t1) / 2; }
    } catch (e) {}
  }

  function begin() {
    closeModal();
    clearInterval(G.timer);
    const g = G;
    if (g.host) clock();
    if (!g.demo && !g.heard) prepare(g).then(ok => {
      if (G !== g || !ok) return;
      g.heard = true;
      if (g.me && g.live.p[g.me]) seat().catch(() => {});
    });
    g.timer = setInterval(() => { if (G !== g) return clearInterval(g.timer); step(); }, 120);
    step();
  }

  function phase() {
    const h = G.head;
    if (h.st === 'lobby') return { ph: 'lobby' };
    let at = h.startAt;
    const t = now();
    if (t < at) return { ph: 'count', left: at - t };
    for (let i = 0; i < h.n; i++) {
      const ask = h.sec * 1000 - (Number(G.live.s['q' + i]) || 0);
      if (t < at + ask) return { ph: 'ask', i, left: at + ask - t, at };
      if (t < at + ask + REV) return { ph: 'show', i, left: at + ask + REV - t };
      at += ask + REV;
    }
    return { ph: 'end' };
  }

  function points(id, upto) {
    let sum = 0, ok = 0;
    const r = G.live.r[id] || {};
    for (let i = 0; i <= upto; i++) {
      const x = r['q' + i];
      if (x && x.c === G.qs[i].a) { ok++; sum += 100 + Math.round(100 * Math.max(0, 1 - x.ms / (G.head.sec * 1000))); }
    }
    return { sum, ok };
  }

  const players = () => G.head.to.filter(id => G.live.p[id]);

  function step() {
    const g = G, p = phase(), key = p.ph + (p.i === undefined ? '' : p.i);
    if (key !== g.shown) {
      g.shown = key;
      if (p.ph === 'ask') g.order = [];
      ({ lobby: drawLobby, count: drawCount, ask: drawAsk, show: drawShow, end: drawEnd })[p.ph](p);
    }
    if (p.ph === 'count') {
      const n = Math.ceil(p.left / 1000), el = box().querySelector('.ar-count');
      if (el && el.dataset.n !== String(n)) { el.dataset.n = n; el.innerHTML = `<span>${n > 3 ? 'استعدّ' : n}</span>`; el.style.fontSize = n > 3 ? '56px' : ''; beep([[n > 3 ? 392 : 523, 0, 0.18]]); }
    }
    if (p.ph === 'ask') {
      const bar = box().querySelector('.ar-time'), total = g.head.sec * 1000;
      if (bar) { bar.firstChild.style.width = Math.max(0, Math.min(100, p.left / total * 100)) + '%'; bar.classList.toggle('hot', p.left < 5000); }
      if (g.demo) bots(p);
      who(p.i);
      if ((g.host || g.demo) && p.left > 2600 && !g.cut['q' + p.i]) { // everyone has fixed his answer: no need to wait
        const all = players();
        if (all.length && all.every(id => ((g.live.r[id] || {})['q' + p.i] || {}).f)) {
          const v = Math.round(p.left - 1600);
          g.cut['q' + p.i] = 1;
          (g.demo ? Promise.resolve() : put('live/s/q' + p.i, v)).then(() => { g.live.s['q' + p.i] = v; }).catch(() => { delete g.cut['q' + p.i]; });
        }
      }
    }
    resend();
    const every = p.ph === 'ask' || p.ph === 'count' ? 900 : p.ph === 'show' ? 1500 : 1800;
    if (!g.demo && !g.busy && Date.now() - g.last > every) pull(p);
  }

  async function pull(p) {
    const g = G;
    g.busy = true;
    try {
      const [h, l] = await Promise.all([get('head'), get('live')]);
      if (G !== g) return;
      if (!h) { // the teacher has ended it
        if (!g.host) { arenaClose(); showToast('أنهى المعيد اللعبة. بارك الله فيك.'); }
      } else if (h.id !== g.head.id) { // another round
        if (g.host) return;
        if (!h.to.includes(g.me)) { arenaClose(); return; }
        const n = fresh(await get(''), false);
        if (G !== g) return;
        n.me = g.me; n.skew = g.skew;
        quiet();
        n.snd = g.snd; // the sounds already here
        G = n;
        hush();
        await seat().catch(() => {});
        begin();
      } else {
        const mine = g.live.r[g.me], sit = g.live.p[g.me], was = JSON.stringify([g.live.p, g.live.x]);
        g.head = h;
        g.live = { p: (l && l.p) || {}, r: (l && l.r) || {}, s: { ...g.live.s, ...((l && l.s) || {}) }, x: (l && l.x) || {} };
        if (g.me) { g.live.r[g.me] = { ...(g.live.r[g.me] || {}), ...(mine || {}) }; if (sit) g.live.p[g.me] = sit; }
        if (p.ph === 'lobby' && was !== JSON.stringify([g.live.p, g.live.x])) { g.shown = ''; }
        if (p.ph === 'end' && !g.settled) { g.settled = true; g.shown = ''; } // the last answers have arrived
      }
      g.net = true;
    } catch (e) { g.net = false; }
    g.last = Date.now();
    g.busy = false;
  }

  function resend() { // an answer that the network lost goes again
    const g = G;
    if (g.demo || !g.me) return;
    Object.keys(g.mine).forEach(q => {
      const x = g.mine[q];
      if (x.sent || x.going || Date.now() - (x.tried || 0) < 1000) return;
      const v = x.v; // he may change it while this one is on its way
      x.going = true;
      x.tried = Date.now();
      put('live/r/' + g.me + '/' + q, v).then(() => { if (x.v === v) x.sent = true; else x.tried = 0; }).catch(() => {}).then(() => { x.going = false; });
    });
  }

  const mineNow = i => (G.live.r[G.me] || {})['q' + i];

  // Until the time is over the answer can be changed; the points follow the moment of the last change
  function answer(c, fix) {
    const p = phase(), q = 'q' + p.i, was = mineNow(p.i);
    if (p.ph !== 'ask' || !G.me || (was && was.f)) return false;
    const v = fix ? { ...was, f: 1 } : { c, ms: Math.max(0, Math.round(now() - p.at)) };
    G.live.r[G.me] = { ...(G.live.r[G.me] || {}), [q]: v };
    const x = G.mine[q] = G.mine[q] || {};
    x.v = v; x.sent = false; x.tried = 0;
    beep(fix ? [[660, 0, 0.1], [880, 0.09, 0.16]] : [[660, 0, 0.12]]);
    resend();
    marks(p.i);
    return true;
  }

  // The chosen answer, and the button that fixes it
  function marks(i) {
    const el = box().querySelector('.ar-fix'), m = mineNow(i), has = !!m && m.c !== '', q = G.qs[i];
    if (q.k !== 'order') box().querySelectorAll('.ar-opt').forEach((b, k) => {
      b.disabled = !G.me || !!(m && m.f);
      b.className = 'ar-opt book-font' + (has && m.c === k ? ' me' : m && m.f ? ' no' : '');
      b.setAttribute('aria-pressed', String(has && m.c === k));
    });
    if (el) el.innerHTML = !G.me || !has ? '' : m.f ? '<p class="ar-ask" style="margin-top:4px;">✓ ثبّتَّ جوابك</p>'
      : '<p class="ar-ask" style="margin:4px 0 8px;">يمكنك تغيير جوابك ما دام الوقت باقياً</p><button type="button" class="ar-ghost" style="margin-top:0;" onclick="arenaFix()">✓ ثبّت جوابي</button>';
  }

  window.arenaPick = function (c) {
    const p = phase(), m = p.ph === 'ask' && mineNow(p.i);
    if (m && m.c === c) return;
    if (answer(c)) quiet();
  };

  window.arenaFix = function () { const p = phase(), m = p.ph === 'ask' && mineNow(p.i); if (m && m.c !== '') { answer(null, true); quiet(); if (G.qs[p.i].k === 'order') words(G.qs[p.i], p.i); } };

  window.arenaWord = function (i) {
    const p = phase(), q = G.qs[p.i];
    if (p.ph !== 'ask' || !G.me || G.order.includes(i) || (mineNow(p.i) || {}).f) return;
    G.order.push(i);
    if (G.order.length === q.o.length) answer(G.order.map(k => q.o[k]).join(' '));
    words(q, p.i);
  };
  window.arenaBack = function () { const p = phase(), m = p.ph === 'ask' && mineNow(p.i); if (p.ph !== 'ask' || (m && m.f)) return; G.order.pop(); if (m && m.c !== '') answer(''); words(G.qs[p.i], p.i); };

  function words(q, i) {
    const el = box().querySelector('.ar-build'), done = !!(mineNow(i) || {}).f;
    if (!el) return;
    el.innerHTML = `<div class="ar-line book-font">${G.order.map(k => esc(q.o[k])).join(' ') || '&nbsp;'}</div>
      <div class="ar-words">${q.o.map((w, k) => `<button type="button" class="ar-opt book-font" style="${G.order.includes(k) ? 'visibility:hidden;' : ''}" ${G.me && !done ? '' : 'disabled'} onclick="arenaWord(${k})">${esc(w)}</button>`).join('')}</div>
      ${G.me && !done && G.order.length ? '<button type="button" class="ar-ghost" onclick="arenaBack()">↩️ تراجع عن آخر كلمة</button>' : ''}`;
  }

  function who(i) {
    const el = box().querySelector('.ar-who');
    if (!el) return;
    const did = id => { const x = (G.live.r[id] || {})['q' + i]; return !!x && x.c !== ''; };
    const html = players().map(id => `<span class="${did(id) ? 'did' : ''}">${called(id)}${did(id) ? ' ✓' : ''}</span>`).join('') + (G.net === false ? '<div style="color:#ffd1a8; margin-top:6px;">الاتصال ضعيف...</div>' : '');
    if (el.innerHTML !== html && el._h !== html) { el._h = html; el.innerHTML = html; }
  }

  const exitCall = () => G.host ? 'arenaLeave()' : 'arenaClose()';
  const title = () => `${(KINDS[G.head.kind] || { icon: '🎲' }).icon} ${(KINDS[G.head.kind] || { name: 'منوّعة' }).name}`;

  function drawLobby() {
    const g = G, inn = players();
    paint(`<div class="ar">
      ${topBar(title(), exitCall())}
      <div class="ar-box" style="text-align:center;"><h4>${g.host ? `دخل ${inn.length} من ${g.head.to.length}` : 'بانتظار اكتمال المتسابقين'}</h4>
        ${g.head.to.map(id => `<div class="ar-seat ${g.live.p[id] ? 'in' : 'out'}"><i>${g.live.p[id] ? face(id).s || '✓' : '⏳'}</i><strong>${esc(face(id).w || nameOf(id))}</strong>${g.host && face(id).w ? `<br><small>${esc(nameOf(id))}</small><br><button type="button" class="ar-x" style="padding:4px 9px; font-size:13px; margin-top:4px;" onclick="arenaUnname('${id}')">احذف اللقب</button>` : ''}${g.live.p[id] && soundsOf(g.qs).length && !g.live.p[id].ok ? '<br><small>⏳ يجهز الصوت</small>' : ''}</div>`).join('')}</div>
      ${g.me ? `
        <p style="text-align:center; font-size:17px;">يبدأ المعيد السباق بعد قليل..</p>` : ''}
      ${g.host ? `<p style="text-align:center; line-height:1.8;">يظهر لهم مربع «لعبة» مكان «درسي» في صفحتهم الرئيسية. ابدأ حين يدخل من تريد${soundsOf(g.qs).length ? '، وتختفي عنهم «يجهز الصوت»' : ''}.</p>
        <button type="button" class="ar-go" ${inn.length ? '' : 'disabled'} onclick="arenaStart()">🏁 ابدأ السباق</button>
        <button type="button" class="ar-ghost" onclick="arenaStop()">إلغاء اللعبة وإخفاؤها عنهم</button>` : ''}
    </div>`);
  }

  window.arenaStart = async function () {
    const g = G, startAt = Math.round(now() + 6500), h = { ...g.head, st: 'run', startAt, endAt: startAt + g.head.n * (g.head.sec * 1000 + REV) };
    try { await put('head', h); } catch (e) { return showToast('تعذّر البدء، تأكد من اتصال الإنترنت.'); }
    if (G === g) { g.head = h; step(); }
  };

  function drawCount() {
    paint(`<div class="ar">${topBar(title(), exitCall())}<div class="ar-count"></div></div>`);
  }

  const ASK = { half: 'ما تتمة البيت؟', word: 'ما الكلمة المفقودة؟', next: 'ما البيت الذي بعده؟', order: 'رتّب الكلمات', ask: 'اختر الجواب الصحيح', num: 'كم رقم هذا البيت؟', poem: 'من أي متن هذا البيت؟', after: 'اسمع البيت، ثم اختر الذي بعده' };

  function drawAsk(p) {
    const q = G.qs[p.i], mine = (G.live.r[G.me] || {})['q' + p.i];
    paint(`<div class="ar">
      ${topBar(`السؤال ${p.i + 1} من ${G.head.n}`, exitCall())}
      <div class="ar-time"><i></i></div>
      <p class="ar-ask">${ASK[q.k]}</p>
      ${q.q ? `<div class="ar-q book-font">${esc(q.q).replace(' ... ', '<br>')}</div>` : ''}
      ${q.snd ? '<button type="button" class="ar-hear" data-hear="-1" onclick="arenaHear(-1)">🔊 اسمع البيت</button>' : ''}
      ${q.k === 'order' ? '<div class="ar-build"></div>' : q.o.map((x, i) => `${q.os ? `<div class="ar-pick"><button type="button" class="ar-mini" data-hear="${i}" onclick="arenaHear(${i})">🔊 اسمع</button>` : ''}<button type="button" class="ar-opt book-font" ${G.me ? '' : 'disabled'} onclick="arenaPick(${i})">${esc(x)}</button>${q.os ? '</div>' : ''}`).join('')}
      <div class="ar-fix"></div>
      <div class="ar-who"></div>
    </div>`);
    if (q.k === 'order') { if (mine && mine.c && !G.order.length) { const used = []; mine.c.split(' ').forEach(w => { const k = q.o.findIndex((x, j) => x === w && !used.includes(j)); if (k >= 0) used.push(k); }); G.order = used; } words(q, p.i); }
    marks(p.i);
    beep([[587, 0, 0.12], [784, 0.12, 0.2]]);
    const g = G;
    if (q.snd && !mine && (g.me || g.demo) && g.snd[q.snd.id]) setTimeout(() => { if (G === g && g.shown === 'ask' + p.i && !(g.live.r[g.me] || {})['q' + p.i]) hear(q.snd, -1); }, 450);
  }

  function drawShow(p) {
    const q = G.qs[p.i], mine = (G.live.r[G.me] || {})['q' + p.i], ok = !!mine && mine.c === q.a, most = G.head.n * 200;
    quiet();
    const lanes = players(), at = s => `calc(${Math.min(1, s / most)} * (100% - 134px))`, gain = points(G.me, p.i).sum - (p.i ? points(G.me, p.i - 1).sum : 0);
    paint(`<div class="ar">
      ${topBar(`السؤال ${p.i + 1} من ${G.head.n}`, exitCall())}
      ${G.me ? `<div class="ar-res" style="color:${ok ? '#8ff0b5' : '#ffd1a8'};">${ok ? `أحسنت ✓ +${gain}` : mine && mine.c !== '' ? 'حاول في التالي' : 'انتهى الوقت'}</div>` : ''}
      <div class="ar-q book-font" style="font-size:22px;">${esc(q.full).replace(' ... ', '<br>')}</div>
      ${lanes.map(id => `<div class="ar-lane ${id === G.me ? 'mine' : ''}"><i data-id="${id}" style="right:${at(p.i ? points(id, p.i - 1).sum : 0)};">${called(id)}</i><em></em></div>`).join('')}
    </div>`);
    if (G.me) beep(ok ? [[659, 0, 0.14], [784, 0.12, 0.14], [1047, 0.24, 0.3]] : [[330, 0, 0.2], [262, 0.18, 0.3]], 0.17);
    const g = G;
    setTimeout(() => { // by then the other answers have arrived
      if (G !== g || g.shown !== 'show' + p.i) return;
      box().querySelectorAll('.ar-lane').forEach(l => { const el = l.querySelector('i'), s = points(el.dataset.id, p.i).sum; if (el.style.right !== at(s)) el.classList.add('run'); el.style.right = at(s); l.querySelector('em').textContent = s; });
    }, 1300);
  }

  function hush() { if (G && G.run && G.run.out) try { G.run.out.gain.setTargetAtTime(0, chime.ctx.currentTime, 0.1); } catch (e) {} }

  function drawEnd() {
    const g = G, first = !g.cheered, list = players().map(id => ({ id, ...points(id, g.head.n - 1) })).sort((a, b) => b.sum - a.sum), w = SKIES.desert || SKIES[Object.keys(SKIES)[0]];
    list.forEach((x, i) => { x.r = i && list[i - 1].sum === x.sum ? list[i - 1].r : i + 1; });
    const win = list.filter(x => x.r === 1 && x.sum), wrong = id => g.qs.filter((q, i) => { const r = (g.live.r[id] || {})['q' + i]; return !r || r.c !== q.a; }).map(q => esc(q.tag));
    const old = box() && box().querySelector('.sky-fire');
    paint(`<div class="scenery">${skyLand('desert')}</div><canvas class="sky-fire"></canvas><div class="ar">
      ${topBar('النتيجة', exitCall())}
      ${win.length ? `<div style="text-align:center; margin:10px 0 18px;"><div style="font-size:64px;">${win.map(x => face(x.id).s).join('') || '🏆'}</div><div class="book-font" style="font-size:30px; font-weight:700; color:#ffe49a;">${win.length > 1 ? 'الفائزون' : 'الفائز'}: ${win.map(x => esc(face(x.id).w || nameOf(x.id))).join(' و')}</div></div>` : ''}
      ${list.map(x => `<div class="ar-row ${x.r === 1 && x.sum ? 'first' : ''}"><span>${['🥇', '🥈', '🥉'][x.r - 1] || x.r} ${both(x.id)}</span><span>${x.sum} <small>(${x.ok}/${g.head.n})</small></span></div>`).join('')}
      <p style="text-align:center; font-size:18px; margin:14px 0;">بارك الله فيكم جميعاً، وزادكم حفظاً وإتقاناً.</p>
      ${g.host ? `<div class="ar-box"><h4>ما يحتاج إلى مراجعة (يظهر لك وحدك)</h4>${list.map(x => `<p style="margin:0 0 6px; line-height:1.8;"><strong>${esc(nameOf(x.id))}:</strong> ${wrong(x.id).join('، ') || 'لم يخطئ ✓'}</p>`).join('')}</div>
        <button type="button" class="ar-go" onclick="arenaAgain()">🔁 جولة أخرى</button>
        <button type="button" class="ar-ghost" onclick="arenaStop()">إنهاء وإخفاء اللعبة عنهم</button>` : `<button type="button" class="ar-go" onclick="${g.demo ? 'arenaHost()' : 'arenaClose()'}">${g.demo ? '✓ انتهت التجربة' : 'الحمد لله'}</button>`}
    </div>`, 'fin');
    box().style.setProperty('--sky', w.sky);
    if (!list.length) return;
    try {
      const c = rankParty(state.ranks[Math.min(2, state.ranks.length - 1)].key), run = g.run || (g.run = { out: null });
      if (first) run.sound = skySound(run, c);
      g.cheered = true;
      const cv = box().querySelector('.sky-fire');
      skyShow(box(), w, c, run, () => G === g && cv.isConnected);
    } catch (e) {}
  }

  window.arenaAgain = function () { hush(); quiet(); clearInterval(G && G.timer); G = null; if (!setup) setup = blank(); drawSetup(); };

  window.arenaStop = async function () {
    try { await put('', null, 'DELETE'); } catch (e) { return showToast('تعذّر الإنهاء، تأكد من اتصال الإنترنت.'); }
    arenaClose();
    showToast('أُخفيت اللعبة عن الطلاب.');
  };

  window.arenaLeave = function () { // the teacher leaves the screen, the game goes on
    arenaClose();
    showToast('اللعبة مستمرة عند الطلاب. افتح «مسابقة» لتعود إليها أو تنهيها.');
  };

  window.arenaClose = function () {
    const g = G;
    hush();
    quiet();
    clearInterval(door);
    if (g) {
      clearInterval(g.timer);
      Object.keys(g.snd).forEach(id => { try { g.snd[id].destroy(); } catch (e) {} });
      if (g.me && !g.demo && g.head.st === 'lobby') fetch(url('live/p/' + g.me), { method: 'DELETE' }).catch(() => {});
    }
    G = null;
    arenaOn = false;
    const el = box();
    if (el) el.remove();
    if (session && session.role === 'student') pullGame();
  };

  function bots(p) {
    const q = G.qs[p.i];
    ['b1', 'b2'].forEach((id, k) => {
      const r = G.live.r[id] = G.live.r[id] || {}, key = 'q' + p.i;
      if (r[key]) return;
      const plan = G['plan' + id + p.i] = G['plan' + id + p.i] || 2500 + Math.random() * G.head.sec * 500;
      if (now() - p.at > plan) r[key] = { c: Math.random() < 0.65 - k * 0.15 ? q.a : -1, ms: plan, f: 1 };
    });
  }
})();
