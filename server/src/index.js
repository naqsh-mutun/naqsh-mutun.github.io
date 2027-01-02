// Naqsh notifications. One room for a class, named by a hash of the class key: whoever holds the key can reach it,
// and the key itself never comes here. A room keeps the devices, the notes that wait for their time, and the daily reminder.
import { DurableObject } from 'cloudflare:workers';

const HOME = 'https://naqsh-mutun.github.io';
const PUSH_HOSTS = /(^|\.)(googleapis\.com|google\.com|samsungosp\.com|samsungapps\.com|samsung\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const text = (x, n) => String(x === undefined || x === null ? '' : x).slice(0, n);
const PART = 1048576, FILE_MAX = 400 * PART, ALL_MAX = 4500 * PART; // a video is kept in parts of 1 MB; the free plan holds 5 GB
const HEX = /^[0-9a-f]{64}$/;
const word = x => /^[\w.:-]{1,80}$/.test(x);

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = origin === (env.ORIGIN || HOME);
    const head = { 'Access-Control-Allow-Origin': ok ? origin : HOME, 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const path = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (path === '/') return new Response('خادم نَقْش يعمل ✓', { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...head } });
    // The video lessons. Each has an address of its own that cannot be guessed, and only the class that came first can add
    const v = /^\/v\/([0-9a-f]{64})(?:\/(\d{1,3}))?$/.exec(path), room = name => env.ROOM.get(env.ROOM.idFromName(name));
    if (v && !v[2] && req.method === 'GET') return room('video:' + v[1]).fetch(req);
    if (v && v[2] && req.method === 'PUT' && ok) {
      if (Number(req.headers.get('Content-Length')) > PART) return new Response('large', { status: 413, headers: head });
      const part = await req.arrayBuffer();
      return Response.json(await room('video:' + v[1]).filmPart(Number(v[2]), part), { headers: head });
    }
    const m = /^\/(v|[0-9a-f]{64})$/.exec(path);
    if (!m || req.method !== 'POST' || !ok) return new Response('no', { status: 403, headers: head });
    const raw = await req.text();
    if (raw.length > 20000) return new Response('large', { status: 413, headers: head });
    let body;
    try { body = JSON.parse(raw); } catch (e) { return new Response('bad', { status: 400, headers: head }); }
    try {
      if (m[1] === 'v') return Response.json(await room('videos').films(body || {}), { headers: head });
      return Response.json(await env.ROOM.get(env.ROOM.idFromName(m[1])).run(body || {}), { headers: head });
    } catch (e) {
      console.log('room', e && e.message);
      return Response.json({ ok: false }, { status: 500, headers: head });
    }
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.db = ctx.storage; }

  async run(q) {
    if (q.do === 'key') return { ok: true, key: (await this.keys()).pub };
    if (q.do === 'join') return this.join(q);
    if (q.do === 'leave') { if (word(q.dev)) await this.db.delete('dev:' + q.dev); return { ok: true }; }
    if (q.do === 'note') return this.note(q);
    if (q.do === 'cancel') { if (word(q.id)) await this.db.delete('job:' + q.id); await this.wake(); return { ok: true }; }
    if (q.do === 'remind') return this.remind(q);
    if (q.do === 'who') { const n = {}; for (const v of (await this.db.list({ prefix: 'dev:' })).values()) n[v.who] = (n[v.who] || 0) + 1; return { ok: true, who: n }; }
    if (q.do === 'wipe') { await this.db.deleteAlarm(); await this.db.deleteAll(); return { ok: true }; }
    return { ok: false };
  }

  /* ---------- Videos: one room named «videos» knows them all, and each video has a room of its own ---------- */
  film(id) { return this.env.ROOM.get(this.env.ROOM.idFromName('video:' + id)); }

  async films(q) {
    if (!HEX.test(q.room)) return { ok: false };
    const owner = await this.db.get('owner');
    if (owner && owner !== q.room) return { ok: false, why: 'owner' };
    if (q.do === 'move') { if (owner && HEX.test(q.to)) await this.db.put('owner', q.to); return { ok: true }; } // the class key has changed
    const all = await this.db.list({ prefix: 'film:' });
    if (q.do === 'used') return { ok: true, used: Array.from(all.values()).reduce((n, f) => n + f.size, 0), max: ALL_MAX };
    if (!HEX.test(q.id)) return { ok: false };
    const key = 'film:' + q.id;
    if (q.do === 'drop') { if (all.has(key)) { await this.film(q.id).filmDrop(); await this.db.delete(key); } return { ok: true }; }
    if (q.do === 'end') {
      if (!all.has(key) || !(await this.film(q.id).filmEnd())) return { ok: false };
      await this.db.put(key, { ...all.get(key), done: true });
      return { ok: true };
    }
    if (q.do !== 'start') return { ok: false };
    const size = Math.floor(Number(q.size));
    if (!(size > 0 && size <= FILE_MAX)) return { ok: false, why: 'size' };
    for (const [k, f] of all) if (!f.done && k !== key && Date.now() - f.at > 864e5) { await this.film(k.slice(5)).filmDrop(); await this.db.delete(k); all.delete(k); } // left half way
    if (all.has(key) || Array.from(all.values()).reduce((n, f) => n + f.size, 0) + size > ALL_MAX) return { ok: false, why: 'full' };
    if (!owner) await this.db.put('owner', q.room);
    await this.db.put(key, { size, at: Date.now(), done: false });
    await this.film(q.id).filmStart(size);
    return { ok: true };
  }

  async filmStart(size) { await this.db.put('film', { size, n: Math.ceil(size / PART), done: false }); }

  async filmPart(i, part) {
    const f = await this.db.get('film');
    if (!f || f.done || i >= f.n || part.byteLength !== (i === f.n - 1 ? f.size - i * PART : PART)) return { ok: false };
    await this.db.put('part:' + i, new Uint8Array(part));
    await this.db.put('has:' + i, 1);
    return { ok: true };
  }

  async filmEnd() {
    const f = await this.db.get('film');
    if (!f || (await this.db.list({ prefix: 'has:' })).size !== f.n) return false;
    await this.db.put('film', { ...f, done: true });
    return true;
  }

  async filmDrop() { await this.db.deleteAll(); }

  async fetch(req) { // the phone asks for a stretch of the video at a time
    const f = await this.db.get('film'), head = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=604800', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': HOME };
    if (!f || !f.done) return new Response('no', { status: 404 });
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
    let a = 0, b = f.size - 1;
    if (m && (m[1] || m[2])) {
      if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else a = Math.max(0, f.size - Number(m[2]));
      if (a > b) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + f.size } });
      head['Content-Range'] = `bytes ${a}-${b}/${f.size}`;
    }
    head['Content-Length'] = String(b - a + 1);
    const db = this.db, pipe = new FixedLengthStream(b - a + 1), out = pipe.writable.getWriter();
    (async () => {
      try {
        for (let at = a; at <= b;) {
          const i = Math.floor(at / PART), part = await db.get('part:' + i, { noCache: true }), to = Math.min(b + 1, (i + 1) * PART);
          await out.write(part.subarray(at - i * PART, to - i * PART));
          at = to;
        }
        await out.close();
      } catch (e) { out.abort(e).catch(() => {}); } // he moved on to another place in the video
    })();
    return new Response(pipe.readable, { status: head['Content-Range'] ? 206 : 200, headers: head });
  }

  keys() { // made once, inside the room, and the secret half never leaves it
    this._keys = this._keys || this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.db.get('vapid');
      if (!k) {
        const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        k = { pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey) };
        await this.db.put('vapid', k);
      }
      return k;
    });
    return this._keys;
  }

  async join({ dev, who, sub }) {
    let host = '', good = false;
    try {
      const u = new URL(sub.endpoint);
      host = u.hostname;
      good = (u.protocol === 'https:' && PUSH_HOSTS.test(host)) || (this.env.TEST_PUSH && u.origin === this.env.TEST_PUSH);
      good = good && sub.endpoint.length < 2000 && un64(sub.p256dh).length === 65 && un64(sub.auth).length === 16;
    } catch (e) { good = false; }
    if (!good || !word(dev) || !word(who)) { console.log('join refused', host); return { ok: false, why: text(host, 80) || 'sub' }; }
    const all = await this.db.list({ prefix: 'dev:' });
    for (const [k, v] of all) if (v.sub.endpoint === sub.endpoint && k !== 'dev:' + dev) await this.db.delete(k);
    if (all.size >= 60 && !all.has('dev:' + dev)) { // the longest unused gives its place
      await this.db.delete(Array.from(all).sort((a, b) => a[1].at - b[1].at)[0][0]);
    }
    await this.db.put('dev:' + dev, { who, sub: { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth }, at: Date.now() });
    return { ok: true };
  }

  async note(q) {
    const to = (Array.isArray(q.to) ? q.to : []).filter(word).slice(0, 100), at = Number(q.at) || 0;
    if (!word(q.id) || !to.length) return { ok: false };
    if (q.by && word(q.by)) await this.db.put('said:' + q.by, Date.now()); // he has recited, so no reminder for him today
    if (await this.db.get('sent:' + q.id)) return { ok: true, sent: 0 };
    const job = { to, at, title: text(q.title, 80), body: text(q.body, 300), go: text(q.go, 20), ttl: Math.min(Math.max(Number(q.ttl) || 86400, 60), 259200) };
    if (at > Date.now() + 5000) {
      if (at > Date.now() + 400 * 864e5) return { ok: false };
      if ((await this.db.list({ prefix: 'job:', limit: 400 })).size >= 400) return { ok: false };
      await this.db.put('job:' + q.id, job);
      await this.wake();
      return { ok: true, waits: true };
    }
    await this.db.delete('job:' + q.id);
    await this.db.put('sent:' + q.id, Date.now());
    return { ok: true, sent: await this.push(job, q.id) };
  }

  async remind(q) {
    const r = { on: !!q.on, min: Math.min(Math.max(Math.floor(Number(q.min)) || 0, 0), 1439), days: (Array.isArray(q.days) ? q.days : []).map(Number).filter(d => d >= 0 && d < 7), off: Math.min(Math.max(Number(q.off) || 0, -840), 840), text: text(q.text, 300), to: (Array.isArray(q.to) ? q.to : []).filter(word).slice(0, 100) };
    await this.db.put('remind', r);
    await this.wake();
    return { ok: true };
  }

  // The next time of the daily reminder after a moment. "off" is minutes east of Greenwich
  nextRemind(r, after) {
    if (!r || !r.on || !r.days.length || !r.to.length) return 0;
    const day0 = Math.floor((after + r.off * 6e4) / 864e5);
    for (let i = 0; i < 9; i++) {
      const at = (day0 + i) * 864e5 + r.min * 6e4 - r.off * 6e4;
      if (at > after && r.days.includes((day0 + i + 4) % 7)) return at;
    }
    return 0;
  }

  async wake() { // one alarm, at the nearest of all that waits
    const jobs = await this.db.list({ prefix: 'job:' }), now = Date.now(), next = this.nextRemind(await this.db.get('remind'), now);
    if (next) await this.db.put('remindAt', next); else await this.db.delete('remindAt');
    const at = Math.min(...Array.from(jobs.values()).map(j => j.at), next || Infinity);
    if (at === Infinity) await this.db.deleteAlarm(); else await this.db.setAlarm(Math.max(at, now + 500));
  }

  async alarm() {
    const now = Date.now(), jobs = await this.db.list({ prefix: 'job:' });
    for (const [k, j] of Array.from(jobs).sort((a, b) => a[1].at - b[1].at)) {
      if (j.at > now + 1000) continue;
      await this.db.delete(k); // before sending: better once than twice
      await this.db.put('sent:' + k.slice(4), now);
      await this.push(j, k.slice(4));
    }
    const due = await this.db.get('remindAt'), r = await this.db.get('remind');
    if (due && due <= now + 1000) {
      await this.db.delete('remindAt');
      if (now - due < 2 * 36e5 && r && r.on) {
        const day = t => Math.floor((t + r.off * 6e4) / 864e5), to = [];
        for (const id of r.to) { const said = await this.db.get('said:' + id); if (!said || day(said) !== day(now)) to.push(id); }
        if (to.length) await this.push({ to, title: 'تنبيه من المعيد', body: r.text, go: 'recite', ttl: 4 * 3600 }, 'daily');
      }
    }
    for (const [k, t] of await this.db.list({ prefix: 'sent:' })) if (now - t > 30 * 864e5) await this.db.delete(k);
    await this.wake();
  }

  async push(job, id) { // how many devices took it
    const keys = await this.keys(), devs = Array.from(await this.db.list({ prefix: 'dev:' })).filter(([, v]) => job.to.includes(v.who)).slice(0, 45);
    const body = enc.encode(JSON.stringify({ title: job.title, body: job.body, go: job.go, id }));
    const done = await Promise.all(devs.map(async ([k, v]) => {
      try {
        const res = await fetch(v.sub.endpoint, {
          method: 'POST',
          headers: { TTL: String(job.ttl), Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await this.vapid(keys, new URL(v.sub.endpoint).origin) },
          body: await seal(body, v.sub),
        });
        if (res.status === 404 || res.status === 410) await this.db.delete(k); // the device has left
        else if (!res.ok) console.log('push', new URL(v.sub.endpoint).hostname, res.status, text(await res.text(), 200));
        return res.ok ? 1 : 0;
      } catch (e) { console.log('push', e && e.message); return 0; }
    }));
    return done.reduce((a, b) => a + b, 0);
  }

  async vapid(keys, aud) {
    const part = x => b64(enc.encode(JSON.stringify(x)));
    const say = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: HOME });
    const key = await crypto.subtle.importKey('jwk', keys.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    return `vapid t=${say}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(say)))}, k=${keys.pub}`;
  }
}

// RFC 8291: only the device itself can read the note, not the push service on the way
async function seal(plain, sub) {
  const theirs = un64(sub.p256dh), auth = un64(sub.auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, pair.privateKey, 256));
  const hkdf = async (ikm, s, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: s, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
  const ikm = await hkdf(shared, auth, join(enc.encode('WebPush: info\0'), theirs, ours), 32);
  const cek = await hkdf(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), join(plain, new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), ours, box);
}
