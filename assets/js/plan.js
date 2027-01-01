/* ==========================================================================
   plan.js — the plan engine.
   Four answers in, one small session out, plus a sentence that explains why.
   It is deliberately rules, not a model call: it has to be instant, free,
   offline and explainable to the person using it.
   ========================================================================== */

window.Roam = window.Roam || {};

Roam.plan = (function () {
  'use strict';

  const GEAR_RANK = { none: 0, mat: 1, dumbbells: 2, gym: 3 };
  const LEVEL_RANK = { new: 0, some: 1, trained: 2 };

  function totalSeconds(session) {
    return session.moves.reduce(function (sum, m) { return sum + m.sec; }, 0);
  }

  function minutesOf(session) {
    return Math.max(1, Math.round(totalSeconds(session) / 60));
  }

  function sessionById(id) {
    return Roam.data.SESSIONS.find(function (s) { return s.id === id; }) || null;
  }

  function allowed(session, profile) {
    const gearOk = GEAR_RANK[session.gear] <= GEAR_RANK[profile.gear || 'none'];
    const levelOk = LEVEL_RANK[session.level] <= LEVEL_RANK[profile.level || 'new'];
    return gearOk && levelOk;
  }

  function library(profile) {
    return Roam.data.SESSIONS.filter(function (s) {
      return allowed(s, profile) && s.id !== 're-entry' && s.id !== 'two-minute';
    });
  }

  /* Pick today's session. Order of concern:
     1. Someone coming back after a gap gets the lightest possible door.
     2. The very first session should be a real first step, not a random pick.
     3. Otherwise: closest to the time they said they have, never the same
        session twice in a row. */

  function forToday(profile) {
    const gap = Roam.state.daysSinceLastSession();
    const last = Roam.state.lastSession();

    if (gap !== null && gap >= 4) {
      return shape(sessionById('re-entry'), 'You have been away ' + gap + ' days. This one is four minutes, and nothing needs catching up.');
    }

    if (!last) {
      const first = pick(profile, 'first-steps', null);
      return shape(first, reason(profile, first));
    }

    const choice = pick(profile, null, last.sessionId);
    return shape(choice, reason(profile, choice));
  }

  function pick(profile, preferredId, avoidId) {
    if (preferredId) {
      const preferred = sessionById(preferredId);
      if (preferred && allowed(preferred, profile)) return preferred;
    }
    const pool = library(profile).filter(function (s) { return s.id !== avoidId; });
    const usable = pool.length ? pool : library(profile);
    const target = Number(profile.time) || 10;
    return usable.slice().sort(function (a, b) {
      return Math.abs(minutesOf(a) - target) - Math.abs(minutesOf(b) - target);
    })[0];
  }

  function reason(profile, session) {
    const minutes = Number(profile.time) || minutesOf(session);
    const gear = profile.gear === 'none' ? 'no gear' : labelFor('gear', profile.gear);
    let line = 'Because you said ' + minutes + ' minutes a day and ' + gear + '.';
    if (minutesOf(session) !== minutes) {
      line += ' This one is ' + minutesOf(session) + '.';
    }
    return line;
  }

  function shape(session, why) {
    return {
      id: session.id,
      title: session.title,
      focus: session.focus,
      intro: session.intro,
      moves: session.moves,
      seconds: totalSeconds(session),
      minutes: minutesOf(session),
      metres: minutesOf(session) * Roam.data.METRES_PER_MINUTE,
      why: why
    };
  }

  function labelFor(kind, key) {
    const list = kind === 'gear' ? Roam.data.GEAR : kind === 'level' ? Roam.data.LEVELS : Roam.data.GOALS;
    const hit = list.find(function (x) { return String(x.key) === String(key); });
    return hit ? hit.label.toLowerCase() : key;
  }

  /* A short, honest read on the week: sessions, minutes, and the gap that
     matters more than any streak. */

  function weekSummary() {
    const s = Roam.state.get();
    const today = Roam.state.dayKey();
    const last7 = s.sessions.filter(function (x) {
      return Roam.state.daysBetween(x.day, today) < 7;
    });
    const minutes = last7.reduce(function (sum, x) { return sum + x.minutes; }, 0);
    const days = {};
    last7.forEach(function (x) { days[x.day] = true; });
    return {
      sessions: last7.length,
      minutes: minutes,
      activeDays: Object.keys(days).length
    };
  }

  function comebackCount() {
    const s = Roam.state.get();
    const days = s.sessions.map(function (x) { return x.day; }).slice().sort();
    let comebacks = 0;
    for (let i = 1; i < days.length; i += 1) {
      if (Roam.state.daysBetween(days[i - 1], days[i]) >= 3) comebacks += 1;
    }
    return comebacks;
  }

  return {
    forToday, totalSeconds, minutesOf, sessionById, library, allowed,
    labelFor, weekSummary, comebackCount
  };
})();
