/* ==========================================================================
   state.js — everything that persists.
   One object in localStorage. Read it through get(), change it through the
   small functions below so no screen has to know how storage works.
   ========================================================================== */

window.Roam = window.Roam || {};

Roam.state = (function () {
  'use strict';

  const KEY = 'roam.state.v1';
  const AVATAR_COLOURS = ['#B7FF00', '#7BD8C0', '#C9B7FF', '#FFC46B', '#FF8FA3'];

  let state = null;

  /* --- Dates ------------------------------------------------------------- */

  function dayKey(date) {
    const d = date ? new Date(date) : new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function daysBetween(aKey, bKey) {
    const a = new Date(aKey + 'T00:00:00');
    const b = new Date(bKey + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  /* --- Shape ------------------------------------------------------------- */

  function blank() {
    return {
      v: 1,
      onboarded: false,
      profile: { name: '', goal: 'feel', time: 10, gear: 'none', level: 'new', createdAt: null },
      crew: { id: '', name: 'The Crew', members: [] },
      sessions: [],
      unlocks: ['Base Camp'],
      cheers: [],
      skips: [],
      ui: { tab: 'today' }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const parsed = JSON.parse(raw);
      const base = blank();
      return Object.assign(base, parsed, {
        profile: Object.assign(base.profile, parsed.profile || {}),
        crew: Object.assign(base.crew, parsed.crew || {}),
        ui: Object.assign(base.ui, parsed.ui || {})
      });
    } catch (err) {
      return blank();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      /* Private mode or a full disk: the app keeps working in memory. */
    }
  }

  function get() {
    if (!state) state = load();
    return state;
  }

  /* --- Onboarding -------------------------------------------------------- */

  function completeOnboarding(answers) {
    const s = get();
    s.profile = Object.assign(s.profile, answers, { createdAt: new Date().toISOString() });
    s.onboarded = true;
    if (!s.crew.id) s.crew.id = makeCrewCode();
    if (!s.crew.name) s.crew.name = 'The Crew';
    addMeToCrew(s.profile.name);
    save();
    return s;
  }

  function updateProfile(patch) {
    const s = get();
    s.profile = Object.assign(s.profile, patch);
    if (patch.name) {
      const me = s.crew.members.find(function (m) { return m.isMe; });
      if (me) me.name = patch.name;
    }
    save();
    return s.profile;
  }

  /* --- Crew -------------------------------------------------------------- */

  function makeCrewCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i += 1) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function addMeToCrew(name) {
    const s = get();
    let me = s.crew.members.find(function (m) { return m.isMe; });
    if (!me) {
      me = {
        id: 'me',
        name: name || 'You',
        initials: initials(name || 'You'),
        colour: AVATAR_COLOURS[0],
        isMe: true,
        metres: 0,
        lastMoveAt: null,
        demo: false
      };
      s.crew.members.unshift(me);
    } else if (name) {
      me.name = name;
      me.initials = initials(name);
    }
    save();
    return me;
  }

  function addCrewMember(name) {
    const s = get();
    const member = {
      id: 'm' + Math.random().toString(36).slice(2, 8),
      name: String(name || 'Friend').trim().slice(0, 24) || 'Friend',
      initials: initials(name),
      colour: AVATAR_COLOURS[s.crew.members.length % AVATAR_COLOURS.length],
      isMe: false,
      metres: 0,
      lastMoveAt: null,
      demo: false
    };
    s.crew.members.push(member);
    save();
    return member;
  }

  function setCrewName(name) {
    const s = get();
    s.crew.name = String(name || 'The Crew').trim().slice(0, 28) || 'The Crew';
    save();
  }

  /* A demo crew so the first run is not an empty room. Clearly labelled in
     the UI, and wiped the moment a real friend joins. */
  function seedDemoCrew() {
    const s = get();
    if (s.crew.members.some(function (m) { return !m.isMe; })) return;
    const now = Date.now();
    const demo = [
      { name: 'Aditi', metres: 410, hoursAgo: 5 },
      { name: 'Rohan', metres: 260, hoursAgo: 26 },
      { name: 'Meera', metres: 180, hoursAgo: 52 }
    ];
    demo.forEach(function (d, i) {
      s.crew.members.push({
        id: 'demo' + i,
        name: d.name,
        initials: initials(d.name),
        colour: AVATAR_COLOURS[(i + 1) % AVATAR_COLOURS.length],
        isMe: false,
        metres: d.metres,
        lastMoveAt: new Date(now - d.hoursAgo * 3600 * 1000).toISOString(),
        demo: true
      });
    });
    save();
  }

  function clearDemoCrew() {
    const s = get();
    s.crew.members = s.crew.members.filter(function (m) { return !m.demo; });
    save();
  }

  /* --- Sessions ---------------------------------------------------------- */

  function addSession(record) {
    const s = get();
    const session = {
      id: 's' + Date.now().toString(36),
      at: new Date().toISOString(),
      day: dayKey(),
      title: record.title,
      sessionId: record.sessionId,
      minutes: record.minutes,
      metres: record.metres,
      moves: record.moves || []
    };
    s.sessions.unshift(session);
    const me = s.crew.members.find(function (m) { return m.isMe; });
    if (me) {
      me.metres += session.metres;
      me.lastMoveAt = session.at;
    }
    save();
    return session;
  }

  function addSkip() {
    const s = get();
    s.skips.unshift({ at: new Date().toISOString(), day: dayKey() });
    save();
  }

  function sessionsOn(dateKey) {
    return get().sessions.filter(function (x) { return x.day === dateKey; });
  }

  function lastSession() {
    const s = get();
    return s.sessions.length ? s.sessions[0] : null;
  }

  function daysSinceLastSession() {
    const last = lastSession();
    if (!last) return null;
    return daysBetween(last.day, dayKey());
  }

  /* --- Cheers ------------------------------------------------------------ */

  function addCheer(toId, kind) {
    const s = get();
    s.cheers.unshift({ to: toId, kind: kind || 'cheer', at: new Date().toISOString() });
    save();
  }

  function hasCheeredToday(toId) {
    const s = get();
    const today = dayKey();
    return s.cheers.some(function (c) {
      return c.to === toId && c.at.slice(0, 10) === today;
    });
  }

  /* --- Milestones -------------------------------------------------------- */

  function unlockMilestones() {
    const s = get();
    const crew = Roam.crew.summary();
    const fresh = [];
    Roam.data.MILESTONES.forEach(function (m) {
      if (crew.metres >= m.at && s.unlocks.indexOf(m.name) === -1) {
        s.unlocks.push(m.name);
        fresh.push(m);
      }
    });
    if (fresh.length) save();
    return fresh;
  }

  /* --- Housekeeping ------------------------------------------------------ */

  function reset() {
    state = blank();
    save();
    return state;
  }

  return {
    get, save, blank, load, reset,
    dayKey, daysBetween,
    completeOnboarding, updateProfile,
    makeCrewCode, addMeToCrew, addCrewMember, setCrewName,
    seedDemoCrew, clearDemoCrew,
    addSession, addSkip, sessionsOn, lastSession, daysSinceLastSession,
    addCheer, hasCheeredToday,
    unlockMilestones,
    AVATAR_COLOURS
  };
})();
