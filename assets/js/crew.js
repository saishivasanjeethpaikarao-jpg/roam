/* ==========================================================================
   crew.js — the trail, the codes, the postcard.
   The crew walks one route together. Distance is the only number that
   matters, and it never goes down.
   ========================================================================== */

window.Roam = window.Roam || {};

Roam.crew = (function () {
  'use strict';

  /* --- Trail maths ------------------------------------------------------- */

  function crewMetres() {
    return Roam.state.get().crew.members.reduce(function (sum, m) {
      return sum + (Number(m.metres) || 0);
    }, 0);
  }

  function summary() {
    const s = Roam.state.get();
    const metres = crewMetres();
    const list = Roam.data.MILESTONES;
    let reached = list[0];
    let next = list[list.length - 1];
    for (let i = 0; i < list.length; i += 1) {
      if (metres >= list[i].at) reached = list[i];
    }
    for (let i = 0; i < list.length; i += 1) {
      if (metres < list[i].at) { next = list[i]; break; }
    }
    const span = Math.max(1, next.at - reached.at);
    const progress = Math.min(1, Math.max(0, (metres - reached.at) / span));
    const today = Roam.state.dayKey();
    const activeToday = s.crew.members.filter(function (m) {
      return m.lastMoveAt && Roam.state.dayKey(m.lastMoveAt) === today;
    });
    return {
      metres: metres,
      reached: reached,
      next: next,
      progress: progress,
      remaining: Math.max(0, next.at - metres),
      members: s.crew.members,
      activeToday: activeToday,
      atEnd: metres >= list[list.length - 1].at
    };
  }

  function movedToday(member) {
    if (!member.lastMoveAt) return false;
    return Roam.state.dayKey(member.lastMoveAt) === Roam.state.dayKey();
  }

  function relative(member) {
    if (!member.lastMoveAt) return 'hasn\u2019t started';
    const days = Roam.state.daysBetween(Roam.state.dayKey(member.lastMoveAt), Roam.state.dayKey());
    if (days <= 0) return 'moved today';
    if (days === 1) return 'moved yesterday';
    return 'last moved ' + days + ' days ago';
  }

  /* --- Codes -------------------------------------------------------------
     No accounts, no server. A crew travels by link:
       ?join=…  someone opening your invite joins the crew
       ?relay=… a friend's finished session, carried back in a chat message
     Both are just the smallest useful facts, base64url-encoded. */

  function encode(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach(function (b) { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(str) {
    try {
      const padded = str.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
      const bytes = Uint8Array.from(binary, function (c) { return c.charCodeAt(0); });
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (err) {
      return null;
    }
  }

  function inviteCode() {
    const s = Roam.state.get();
    return encode({ t: 'join', c: s.crew.id, n: s.crew.name, m: s.profile.name || '' });
  }

  function inviteUrl() {
    const base = location.origin + location.pathname;
    return base + '?join=' + inviteCode();
  }

  function relayCode() {
    const s = Roam.state.get();
    const me = s.crew.members.find(function (m) { return m.isMe; });
    return encode({
      t: 'relay',
      c: s.crew.id,
      n: (me && me.name) || 'A friend',
      m: (me && me.metres) || 0,
      a: new Date().toISOString()
    });
  }

  function relayUrl() {
    return location.origin + location.pathname + '?relay=' + relayCode();
  }

  /* Apply an invite: join someone else's crew (or add them to yours). */
  function applyInvite(payload) {
    const s = Roam.state.get();
    if (!payload || payload.t !== 'join') return { ok: false };
    if (!s.crew.id) s.crew.id = payload.c;
    if (payload.c !== s.crew.id) {
      return { ok: false, reason: 'That invite is for a different crew.' };
    }
    if (payload.n) s.crew.name = payload.n;
    let added = null;
    if (payload.m) {
      const exists = s.crew.members.some(function (m) {
        return !m.isMe && m.name.toLowerCase() === String(payload.m).toLowerCase();
      });
      if (!exists) {
        Roam.state.clearDemoCrew();
        added = Roam.state.addCrewMember(payload.m);
      }
    }
    Roam.state.save();
    return { ok: true, added: added, crew: s.crew.name };
  }

  /* Apply a friend's update carried back in a chat message. */
  function applyRelay(payload) {
    const s = Roam.state.get();
    if (!payload || payload.t !== 'relay') return { ok: false };
    if (payload.c && s.crew.id && payload.c !== s.crew.id) {
      return { ok: false, reason: 'That update is from another crew.' };
    }
    const name = String(payload.n || 'Friend').slice(0, 24);
    let member = s.crew.members.find(function (m) {
      return !m.isMe && m.name.toLowerCase() === name.toLowerCase();
    });
    if (!member) {
      Roam.state.clearDemoCrew();
      member = Roam.state.addCrewMember(name);
    }
    const incoming = Number(payload.m) || 0;
    if (incoming > member.metres) {
      member.metres = incoming;
      member.lastMoveAt = payload.a || new Date().toISOString();
      member.demo = false;
    }
    Roam.state.save();
    return { ok: true, member: member, metres: member.metres };
  }

  /* --- Postcard ----------------------------------------------------------
     The thing you send to the group chat. Drawn on a canvas so it is a real
     image, not a screenshot of the app. */

  function drawPostcard(opts) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050706';
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, -120, 40, W / 2, -120, 900);
    glow.addColorStop(0, 'rgba(183,255,0,0.16)');
    glow.addColorStop(1, 'rgba(16,26,16,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 2;
    roundRect(ctx, 80, 140, W - 160, H - 280, 40);
    ctx.stroke();

    ctx.fillStyle = '#A4AEA5';
    ctx.font = '600 30px Manrope, sans-serif';
    ctx.fillText(String(opts.eyebrow || 'ROAM').toUpperCase(), 130, 240);

    ctx.fillStyle = '#F4F7F2';
    ctx.font = '800 44px Manrope, sans-serif';
    wrap(ctx, opts.crew || 'The Crew', 130, 320, W - 260, 56);

    ctx.fillStyle = '#B7FF00';
    ctx.font = '800 200px Manrope, sans-serif';
    ctx.fillText(String(opts.big || ''), 130, 620);

    ctx.fillStyle = '#A4AEA5';
    ctx.font = '600 38px Manrope, sans-serif';
    ctx.fillText(String(opts.bigLabel || ''), 134, 680);

    ctx.fillStyle = '#F4F7F2';
    ctx.font = '700 46px Manrope, sans-serif';
    wrap(ctx, opts.headline || 'Every rep moves you forward.', 130, 810, W - 260, 62);

    ctx.fillStyle = '#A4AEA5';
    ctx.font = '500 34px Manrope, sans-serif';
    wrap(ctx, opts.line || '', 130, 900, W - 260, 50);

    ctx.fillStyle = '#B7FF00';
    ctx.beginPath();
    ctx.arc(148, H - 240, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F4F7F2';
    ctx.font = '800 34px Manrope, sans-serif';
    ctx.fillText('roam', 180, H - 228);

    ctx.fillStyle = '#A4AEA5';
    ctx.font = '500 28px Manrope, sans-serif';
    ctx.fillText(opts.footer || 'No streaks. No guilt.', 180, H - 188);

    return canvas;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let cursor = y;
    words.forEach(function (word) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cursor);
        line = word;
        cursor += lineHeight;
      } else {
        line = test;
      }
    });
    if (line) ctx.fillText(line, x, cursor);
    return cursor;
  }

  function sharePostcard(opts) {
    const canvas = drawPostcard(opts);
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) { resolve(false); return; }
        const file = new File([blob], 'roam-postcard.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], text: opts.shareText || 'Every rep moves you forward.' })
            .then(function () { resolve(true); })
            .catch(function () { download(blob); resolve(true); });
          return;
        }
        download(blob);
        resolve(true);
      }, 'image/png');
    });
  }

  function download(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roam-postcard.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  return {
    summary, crewMetres, movedToday, relative,
    inviteCode, inviteUrl, relayCode, relayUrl,
    applyInvite, applyRelay, encode, decode,
    drawPostcard, sharePostcard
  };
})();
