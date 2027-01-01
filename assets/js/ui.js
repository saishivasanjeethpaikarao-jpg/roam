/* ==========================================================================
   ui.js — every screen, as a string of HTML.
   Rendering is one-way: build the markup, hand it to app.js, then attach
   behaviour there with data-act attributes. No framework, no build step.
   ========================================================================== */

window.Roam = window.Roam || {};

Roam.ui = (function () {
  'use strict';

  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function shortDate(d) {
    const date = d ? new Date(d) : new Date();
    return DAYS[date.getDay()] + ' ' + date.getDate() + ' ' + MONTHS[date.getMonth()];
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Still up';
    if (h < 12) return 'Morning';
    if (h < 17) return 'Afternoon';
    return 'Evening';
  }

  /* --- Icons ------------------------------------------------------------- */

  const ICONS = {
    today: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/>',
    trail: '<path d="M5.5 19c0-3.6 2.8-4.4 6.5-4.4s6.5-.8 6.5-4.4-2.8-4.4-6.5-4.4"/><circle cx="5.5" cy="19" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="5.8" r="1.6" fill="currentColor" stroke="none"/>',
    log: '<path d="M5 19v-6.5M12 19V5M19 19v-9.5"/>',
    you: '<circle cx="12" cy="8.4" r="3.6"/><path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6"/>',
    spark: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.6 6.6l2.4 2.4M15 15l2.4 2.4M17.4 6.6L15 9M9 15l-2.4 2.4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h13M12 5.5l6.5 6.5-6.5 6.5"/>',
    share: '<path d="M12 4v11M8 7.5L12 4l4 3.5M5 14v5a1 1 0 001 1h12a1 1 0 001-1v-5"/>',
    link: '<path d="M10.5 13.5a4 4 0 005.7 0l2.3-2.3a4 4 0 10-5.7-5.7L11.5 6.8"/><path d="M13.5 10.5a4 4 0 00-5.7 0l-2.3 2.3a4 4 0 105.7 5.7l1.3-1.3"/>',
    pause: '<path d="M9 5.5v13M15 5.5v13"/>',
    skip: '<path d="M6 5.5l9 6.5-9 6.5z" fill="currentColor" stroke="none"/><path d="M18 5.5v13"/>'
  };

  function icon(name, size) {
    const s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* --- Shared pieces ----------------------------------------------------- */

  function brand() {
    return '<div class="brand"><span class="brand-dot"></span>roam</div>';
  }

  function avatar(member, opts) {
    const o = opts || {};
    const classes = ['avatar'];
    if (o.large) classes.push('avatar-lg');
    if (o.ring) classes.push('avatar-ring');
    if (o.dim) classes.push('avatar-dim');
    return '<div class="' + classes.join(' ') + '" style="background:' + member.colour + '">' +
      esc(member.initials || '?') + '</div>';
  }

  function tabbar(active) {
    const tabs = [
      { id: 'today', label: 'Today', icon: 'today' },
      { id: 'trail', label: 'Trail', icon: 'trail' },
      { id: 'log', label: 'Log', icon: 'log' },
      { id: 'you', label: 'You', icon: 'you' }
    ];
    return tabs.map(function (t) {
      return '<button data-act="tab" data-tab="' + t.id + '" class="' + (active === t.id ? 'active' : '') +
        '" aria-label="' + t.label + '">' + icon(t.icon, 20) + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  /* --- Onboarding --------------------------------------------------------
     0 welcome · 1-4 questions · 5 name · 6 plan reveal */

  function onboarding(state, step, draft) {
    const d = draft || {};
    const total = 6;
    let body = '';

    if (step === 0) {
      body =
        brand() +
        '<div class="onboard-body">' +
          '<div class="sp-20"></div>' +
          '<h1>Fitness your crew<br>actually keeps.</h1>' +
          '<div class="sp-16"></div>' +
          '<p class="lede">One small session a day. Every rep moves a shared trail forward, ' +
          'so the group moves even when you are not in the same room.</p>' +
          '<div class="sp-20"></div>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap">' +
            '<span class="chip">No streaks</span>' +
            '<span class="chip">No guilt</span>' +
            '<span class="chip">No account</span>' +
          '</div>' +
        '</div>' +
        '<button class="btn btn-primary" data-act="ob-next">Start</button>' +
        '<div class="sp-8"></div>' +
        '<p class="small" style="text-align:center">Takes 40 seconds. Nothing to sign up for.</p>';
      return body;
    }

    if (step === 6) {
      const plan = Roam.plan.forToday(state.profile);
      body =
        '<div class="onboard-body">' +
          '<span class="eyebrow">Your plan</span>' +
          '<div class="sp-12"></div>' +
          '<h1>Your first step<br>is ' + esc(plan.title) + '.</h1>' +
          '<div class="sp-16"></div>' +
          '<p class="lede">' + esc(plan.why) + '</p>' +
          '<div class="sp-20"></div>' +
          '<div class="card">' +
            '<div class="row-between"><span class="eyebrow">First step</span><span class="chip chip-accent">' + plan.minutes + ' min</span></div>' +
            '<div class="sp-12"></div>' +
            '<h2>' + esc(plan.title) + '</h2>' +
            '<div class="sp-8"></div>' +
            '<p class="small">' + esc(plan.intro) + '</p>' +
            '<div class="sp-12"></div>' +
            '<ul class="move-list">' + plan.moves.slice(0, 3).map(function (m) {
              return '<li><span class="bullet"></span><span><b>' + esc(m.name) + '</b> \u00b7 ' + esc(m.amount) + '</span></li>';
            }).join('') + '</ul>' +
          '</div>' +
        '</div>' +
        '<button class="btn btn-primary" data-act="ob-finish">Start my first step</button>' +
        '<button class="btn btn-quiet" data-act="ob-finish-quiet">Just show me the app</button>';
      return body;
    }

    let question = '';
    let options = '';
    let key = '';

    if (step === 1) {
      question = 'What do you want from this?';
      key = 'goal';
      options = Roam.data.GOALS.map(function (g) {
        return choice(g.key, g.label, g.hint, d.goal === g.key);
      }).join('');
    } else if (step === 2) {
      question = 'On a normal day, how long have you got?';
      key = 'time';
      options = Roam.data.TIMES.map(function (t) {
        return choice(t.key, t.label, t.hint, String(d.time) === String(t.key));
      }).join('');
    } else if (step === 3) {
      question = 'What do you have?';
      key = 'gear';
      options = Roam.data.GEAR.map(function (g) {
        return choice(g.key, g.label, g.hint, d.gear === g.key);
      }).join('');
    } else if (step === 4) {
      question = 'Where are you starting?';
      key = 'level';
      options = Roam.data.LEVELS.map(function (l) {
        return choice(l.key, l.label, l.hint, d.level === l.key);
      }).join('');
    } else if (step === 5) {
      question = 'What should the crew call you?';
      options = '<input class="field" id="nameInput" maxlength="24" placeholder="Your first name" ' +
        'value="' + esc(d.name || '') + '" autocomplete="off">' +
        '<div class="sp-12"></div>' +
        '<input class="field" id="crewInput" maxlength="28" placeholder="Crew name (optional)" ' +
        'value="' + esc(d.crewName || '') + '" autocomplete="off">';
      key = 'name';
    }

    body =
      '<div class="onboard-body">' +
        '<div class="row-between">' +
          '<span class="eyebrow">' + (step === 5 ? 'Last one' : 'Question ' + step + ' of 5') + '</span>' +
          '<div class="dots">' + Array.from({ length: total - 1 }).map(function (_, i) {
            return '<i class="' + (i < step ? 'on' : '') + '"></i>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="sp-20"></div>' +
        '<h1>' + esc(question) + '</h1>' +
        '<div class="sp-20"></div>' +
        '<div data-key="' + key + '">' + options + '</div>' +
      '</div>' +
      '<button class="btn btn-primary" data-act="ob-next" id="obNext">' +
        (step === 5 ? 'Continue' : 'Next') + '</button>' +
      '<button class="btn btn-quiet" data-act="ob-back">Back</button>';

    return body;
  }

  function choice(key, label, hint, selected) {
    return '<button class="choice ' + (selected ? 'selected' : '') + '" data-act="ob-choice" data-key="' +
      esc(key) + '">' +
      '<span class="grow"><span class="choice-label">' + esc(label) + '</span>' +
      '<span class="choice-hint">' + esc(hint) + '</span></span>' +
      '<span class="choice-tick">' + (selected ? '&#10003;' : '') + '</span>' +
      '</button>';
  }

  /* --- Today ------------------------------------------------------------- */

  function today(state) {
    const crew = Roam.crew.summary();
    const plan = Roam.plan.forToday(state.profile);
    const name = state.profile.name || 'you';
    const todaySessions = Roam.state.sessionsOn(Roam.state.dayKey());
    const done = todaySessions.length > 0;
    const todayMinutes = todaySessions.reduce(function (sum, x) { return sum + x.minutes; }, 0);
    const todayMetres = todaySessions.reduce(function (sum, x) { return sum + x.metres; }, 0);
    const moved = crew.activeToday.length;
    const totalMembers = crew.members.length;

    const hero = done
      ? '<div class="row-between">' +
          '<span class="eyebrow">Done today</span>' +
          '<span class="chip chip-accent">+' + todayMetres + ' m</span>' +
        '</div>' +
        '<div class="sp-14"></div>' +
        '<div class="bignum">' + todayMinutes + '<span class="unit">min</span></div>' +
        '<div class="sp-10"></div>' +
        '<h2>You moved today.</h2>' +
        '<div class="sp-6"></div>' +
        '<p class="small">' + esc(todaySessions.map(function (x) { return x.title; }).join(' + ')) +
          '. The crew picked up ' + todayMetres + ' m from you.</p>' +
        '<div class="why">' + icon('spark', 14) + '<span>' +
          (crew.atEnd ? 'Route complete. Time to pick the next one together.' :
            'The crew is ' + crew.remaining + ' m from ' + crew.next.name + '.') + '</span></div>' +
        '<div class="sp-16"></div>' +
        '<button class="btn btn-primary" data-act="start">One more small one</button>' +
        '<button class="btn btn-quiet" data-act="tab" data-tab="trail">See the trail</button>'
      : '<div class="row-between">' +
          '<span class="eyebrow">Today\u2019s step</span>' +
          '<span class="chip">' + esc(plan.focus) + '</span>' +
        '</div>' +
        '<div class="sp-14"></div>' +
        '<div class="bignum">' + plan.minutes + '<span class="unit">min</span></div>' +
        '<div class="sp-10"></div>' +
        '<h2>' + esc(plan.title) + '</h2>' +
        '<div class="sp-6"></div>' +
        '<p class="small">' + esc(plan.intro) + '</p>' +
        '<ul class="move-list">' + plan.moves.slice(0, 3).map(function (m) {
          return '<li><span class="bullet"></span><span><b>' + esc(m.name) + '</b> \u00b7 ' + esc(m.amount) + '</span></li>';
        }).join('') + '</ul>' +
        '<div class="why">' + icon('spark', 14) + '<span>' + esc(plan.why) + '</span></div>' +
        '<div class="sp-16"></div>' +
        '<button class="btn btn-primary" data-act="start">Start</button>' +
        '<button class="btn btn-quiet" data-act="skip">Not today</button>' +
        '<div style="text-align:center"><button class="link-quiet" data-act="log-manual">Already moved? Log it</button></div>';

    return '' +
      '<div class="topbar">' + brand() + '<span class="chip">' + shortDate() + '</span></div>' +
      '<h1>' + esc(greeting()) + ', ' + esc(name) + '</h1>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">' + crewLine(crew, moved, totalMembers) + '</p>' +
      '<div class="sp-20"></div>' +

      '<div class="card card-hero today-hero">' + hero + '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between">' +
          '<h2>Crew</h2>' +
          '<span class="small">' + moved + ' of ' + totalMembers + ' moved today</span>' +
        '</div>' +
        '<div class="sp-14"></div>' +
        '<div class="crew-strip">' + crew.members.map(function (m) {
          const on = Roam.crew.movedToday(m);
          return '<button class="crew-chip" data-act="cheer" data-member="' + m.id + '">' +
            avatar(m, { ring: on, dim: !on }) +
            '<span>' + esc((m.name || '').split(' ')[0]) + '</span>' +
            '</button>';
        }).join('') + '</div>' +
        '<div class="sp-12"></div>' +
        '<p class="small">' + cheerHint(state, crew) + '</p>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card" data-act="tab" data-tab="trail">' +
        '<div class="row-between">' +
          '<span class="eyebrow">The trail</span>' +
          '<span class="small accent">' + (crew.atEnd ? 'route complete' : crew.remaining + ' m to go') + '</span>' +
        '</div>' +
        '<div class="sp-12"></div>' +
        '<div class="row-between">' +
          '<h2>' + esc(crew.next.name) + '</h2>' +
          '<span class="small">' + crew.metres + ' m</span>' +
        '</div>' +
        '<div class="sp-12"></div>' +
        '<div class="progress"><i style="width:' + Math.round(crew.progress * 100) + '%"></i></div>' +
      '</div>';
  }

  function crewLine(crew, moved, total) {
    if (crew.atEnd) return 'The crew finished the route. Time to pick a new one.';
    if (moved === 0) return 'Nobody has moved yet today. First one in gets the trail going.';
    if (moved === 1) return 'One of the crew has moved today. ' + crew.remaining + ' m to ' + crew.next.name + '.';
    return moved + ' of ' + total + ' have moved today. ' + crew.remaining + ' m to ' + crew.next.name + '.';
  }

  function cheerHint(state, crew) {
    const others = crew.members.filter(function (m) { return !m.isMe; });
    const pending = others.filter(function (m) { return !Roam.crew.movedToday(m); });
    if (!others.length) return 'Invite someone. A crew of one is just a to-do list.';
    if (!pending.length) return 'Everyone moved today. Tap a face to send a cheer.';
    return 'Tap a face to cheer someone on. No scores, no leaderboard.';
  }

  /* --- Trail ------------------------------------------------------------- */

  function trail(state) {
    const crew = Roam.crew.summary();
    const s = state;
    const invited = s.crew.members.filter(function (m) { return !m.isMe; });

    return '' +
      '<div class="topbar">' +
        '<div><span class="eyebrow">The trail</span><h1 style="margin-top:6px">' + esc(s.crew.name) + '</h1></div>' +
        '<button class="btn-pill" data-act="invite">' + icon('link', 14) + 'Invite</button>' +
      '</div>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">' + crew.metres + ' m walked together. Everyone\u2019s minutes land on the same route.</p>' +
      '<div class="sp-16"></div>' +

      '<div class="card trail-card">' +
        '<svg class="trail-svg" viewBox="0 0 320 148" id="trailSvg" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="trailDone" x1="0" y1="0" x2="1" y2="0">' +
              '<stop offset="0" stop-color="#B7FF00" stop-opacity="0.35"/>' +
              '<stop offset="1" stop-color="#B7FF00"/>' +
            '</linearGradient>' +
            '<filter id="glowDot" x="-60%" y="-60%" width="220%" height="220%">' +
              '<feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
            '</filter>' +
          '</defs>' +
          '<path id="trailBase" d="M18 116 C 58 116, 66 66, 104 64 S 156 108, 196 96 S 244 34, 302 36" ' +
            'fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M18 116 C 58 116, 66 66, 104 64 S 156 108, 196 96 S 244 34, 302 36" ' +
            'fill="none" stroke="url(#trailDone)" stroke-width="3" stroke-linecap="round" ' +
            'stroke-dasharray="0 999" id="trailProgress"/>' +
          '<g id="trailMarkers"></g>' +
        '</svg>' +
        '<div class="sp-16"></div>' +
        '<div class="row-between">' +
          '<div>' +
            '<span class="eyebrow">' + (crew.atEnd ? 'Route complete' : 'Next stop') + '</span>' +
            '<h2 style="margin-top:4px">' + esc(crew.next.name) + '</h2>' +
          '</div>' +
          '<div style="text-align:right">' +
            '<div class="bignum" style="font-size:32px">' + (crew.atEnd ? '\u2713' : crew.remaining) + '</div>' +
            '<span class="micro">' + (crew.atEnd ? 'done' : 'metres') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="sp-12"></div>' +
        '<div class="progress"><i style="width:' + Math.round(crew.progress * 100) + '%"></i></div>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between"><h2>Postcards</h2>' +
          '<span class="small">' + s.unlocks.length + ' of ' + Roam.data.MILESTONES.length + '</span></div>' +
        '<div class="sp-8"></div>' +
        Roam.data.MILESTONES.map(function (m) {
          const done = s.unlocks.indexOf(m.name) !== -1;
          return '<div class="milestone-row">' +
            '<div class="milestone-dot ' + (done ? 'done' : '') + '">' + (done ? '&#10003;' : m.at) + '</div>' +
            '<div class="grow">' +
              '<div style="font-weight:700;font-size:14px">' + esc(m.name) + '</div>' +
              '<div class="small" style="font-size:12px">' + (done ? esc(m.line) : m.at + ' m \u00b7 locked') + '</div>' +
            '</div>' +
            (done ? '<button class="cheer" data-act="postcard" data-name="' + esc(m.name) + '">Share</button>' : '') +
            '</div>';
        }).join('') +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between"><h2>The crew</h2>' +
          (invited.some(function (m) { return m.demo; }) ? '<span class="demo-tag">demo crew</span>' : '') +
        '</div>' +
        '<div class="sp-8"></div>' +
        crew.members.map(function (m) {
          const on = Roam.crew.movedToday(m);
          const cheered = Roam.state.hasCheeredToday(m.id);
          return '<div class="member-row">' +
            avatar(m, { ring: on, dim: !on }) +
            '<div class="grow">' +
              '<div style="font-weight:700;font-size:14px">' + esc(m.name) + (m.isMe ? ' \u00b7 you' : '') + '</div>' +
              '<div class="small" style="font-size:12px">' + esc(Roam.crew.relative(m)) + ' \u00b7 ' + m.metres + ' m</div>' +
            '</div>' +
            (m.isMe ? '' : '<button class="cheer ' + (cheered ? 'done' : '') + '" data-act="cheer" data-member="' + m.id + '">' +
              (cheered ? 'Cheered' : 'Cheer') + '</button>') +
            '</div>';
        }).join('') +
        '<div class="sp-12"></div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="invite">Invite a friend</button>' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="relay">Send my update</button>' +
        '</div>' +
        '<div class="sp-10"></div>' +
        '<p class="small" style="font-size:12px">No accounts, no server. Invites and updates travel as links you ' +
        'send each other, so the crew works from any phone.</p>' +
      '</div>';
  }

  /* --- Log --------------------------------------------------------------- */

  function log(state) {
    const week = Roam.plan.weekSummary();
    const comebacks = Roam.plan.comebackCount();
    const days = last14();
    const maxMin = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([10]));

    return '' +
      '<div class="topbar">' + brand() + '<span class="chip">This week</span></div>' +
      '<h1>Your moves</h1>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">No streak to break. Just the record of showing up.</p>' +
      '<div class="sp-16"></div>' +

      '<div class="stat-grid">' +
        '<div class="stat"><b>' + week.sessions + '</b><span>sessions</span></div>' +
        '<div class="stat"><b>' + week.minutes + '</b><span>minutes</span></div>' +
        '<div class="stat"><b>' + week.activeDays + '</b><span>days</span></div>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between"><span class="eyebrow">Last 14 days</span>' +
          '<span class="small">' + (week.activeDays ? week.activeDays + ' active' : 'nothing yet') + '</span></div>' +
        '<div class="bars">' + days.map(function (d) {
          const h = Math.round((d.minutes / maxMin) * 78);
          return '<div class="bar ' + (d.minutes ? 'has' : '') + '" style="height:' + Math.max(4, h) + 'px" ' +
            'title="' + d.label + '">' + (d.isToday ? '<span>today</span>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div style="height:26px"></div>' +
        '<p class="small">' + (comebacks
          ? 'You came back after a gap ' + comebacks + (comebacks === 1 ? ' time' : ' times') + '. That is the hard part, and it is already in your record.'
          : 'When you miss a few days, nothing resets here. Come back whenever.') + '</p>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between"><h2>Sessions</h2><span class="small">' + state.sessions.length + ' total</span></div>' +
        '<div class="sp-8"></div>' +
        (state.sessions.length ? state.sessions.slice(0, 12).map(function (x) {
          return '<div class="log-row">' +
            '<div class="log-day">' + shortDate(x.at).replace(/ \d{4}/, '') + '</div>' +
            '<div class="grow">' +
              '<div style="font-weight:700;font-size:14px">' + esc(x.title) + '</div>' +
              '<div class="small" style="font-size:12px">' + x.minutes + ' min \u00b7 moved the crew ' + x.metres + ' m</div>' +
            '</div>' +
            '<span class="chip">' + x.minutes + 'm</span>' +
            '</div>';
        }).join('') : '<p class="small">Your first session will appear here. The log starts the day you start.</p>') +
      '</div>';
  }

  function last14() {
    const out = [];
    const today = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = Roam.state.dayKey(d);
      const sessions = Roam.state.sessionsOn(key);
      out.push({
        key: key,
        label: shortDate(d),
        minutes: sessions.reduce(function (s, x) { return s + x.minutes; }, 0),
        isToday: i === 0
      });
    }
    return out;
  }

  /* --- You --------------------------------------------------------------- */

  function you(state) {
    const p = state.profile;
    const me = state.crew.members.find(function (m) { return m.isMe; }) || { initials: '?', colour: '#B7FF00' };
    const gearLabel = Roam.plan.labelFor('gear', p.gear);
    const levelLabel = Roam.plan.labelFor('level', p.level);
    const goalLabel = Roam.plan.labelFor('goal', p.goal);

    return '' +
      '<div class="topbar">' + brand() + '<span class="chip">You</span></div>' +
      '<div class="card">' +
        '<div class="row">' +
          avatar(me, { large: true }) +
          '<div class="grow">' +
            '<h2>' + esc(p.name || 'You') + '</h2>' +
            '<div class="small">' + esc(goalLabel) + ' \u00b7 ' + esc(levelLabel) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="sp-14"></div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap">' +
          '<span class="chip chip-accent">' + p.time + ' min a day</span>' +
          '<span class="chip">' + esc(gearLabel) + '</span>' +
          '<span class="chip">' + esc(state.crew.name) + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<h2>Your plan</h2>' +
        '<div class="sp-8"></div>' +
        '<p class="small">Four answers build the plan. Change one and today\u2019s step changes with it.</p>' +
        '<div class="sp-14"></div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="replan">Change my plan</button>' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="tab" data-tab="today">Today\u2019s step</button>' +
        '</div>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<div class="row-between"><h2>The crew</h2><span class="chip">' + esc(state.crew.id) + '</span></div>' +
        '<div class="sp-8"></div>' +
        '<p class="small">Crew code ' + esc(state.crew.id) + '. Send it to a friend and they join the same trail.</p>' +
        '<div class="sp-12"></div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="invite">Copy invite</button>' +
          '<button class="btn btn-secondary" style="height:46px;font-size:14px" data-act="relay">Send update</button>' +
        '</div>' +
        (state.crew.members.some(function (m) { return m.demo; })
          ? '<div class="sp-10"></div><p class="small" style="font-size:12px">This crew has demo members so you can ' +
            'see how the trail feels. Inviting a real friend clears them.</p>' +
            '<div class="sp-8"></div><button class="btn btn-quiet" data-act="clear-demo">Clear demo members</button>'
          : '') +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<div class="card">' +
        '<h2>Housekeeping</h2>' +
        '<div class="sp-8"></div>' +
        '<p class="small">Everything stays on this phone. Nothing is sent anywhere, there is no account and no ' +
        'server to break.</p>' +
        '<div class="sp-12"></div>' +
        '<button class="btn btn-quiet" data-act="reset">Start over</button>' +
      '</div>' +

      '<div class="sp-12"></div>' +
      '<p class="small" style="font-size:12px;opacity:.85">Roam is not medical advice. If something hurts, stop and ' +
      'ask someone qualified. Built for the SKG Round 2 challenge.</p>';
  }

  /* --- Session player ---------------------------------------------------- */

  function player(session, index, remaining, paused) {
    const move = session.moves[index];
    const next = session.moves[index + 1];
    const total = session.seconds;
    const elapsed = session.moves.slice(0, index).reduce(function (s, m) { return s + m.sec; }, 0);
    const done = total - (total - elapsed - remaining);
    const pct = Math.min(1, Math.max(0, done / total));
    const circumference = 2 * Math.PI * 112;

    return '<div class="overlay-inner">' +
      '<div class="player-head">' +
        '<button class="icon-btn" data-act="player-close" aria-label="Close">' + icon('close', 18) + '</button>' +
        '<div style="text-align:center">' +
          '<div class="micro">' + esc(session.title) + '</div>' +
          '<div class="small" style="font-size:12px">move ' + (index + 1) + ' of ' + session.moves.length + '</div>' +
        '</div>' +
        '<div style="width:40px"></div>' +
      '</div>' +

      '<div class="player-body">' +
        '<div class="ring">' +
          '<svg width="258" height="258" viewBox="0 0 258 258">' +
            '<circle cx="129" cy="129" r="112" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="8"/>' +
            '<circle cx="129" cy="129" r="112" fill="none" stroke="#B7FF00" stroke-width="8" ' +
              'stroke-linecap="round" stroke-dasharray="' + circumference + '" ' +
              'stroke-dashoffset="' + (circumference * (1 - pct)) + '" ' +
              'style="transition:stroke-dashoffset 900ms linear"/>' +
          '</svg>' +
          '<div class="ring-time"><div class="t">' + fmt(remaining) + '</div>' +
            '<div class="l">' + (paused ? 'paused' : 'left') + '</div></div>' +
        '</div>' +
        '<div class="move-name">' + esc(move.name) + '</div>' +
        '<div class="sp-6"></div>' +
        '<div class="move-cue">' + esc(move.cue) + '</div>' +
        '<div class="next-up">' + (next ? 'Next: ' + esc(next.name) : 'Last one. Finish strong.') + '</div>' +
      '</div>' +

      '<div class="row" style="gap:10px">' +
        '<button class="btn btn-secondary" style="flex:1" data-act="player-pause">' +
          icon('pause', 18) + (paused ? 'Resume' : 'Pause') + '</button>' +
        '<button class="btn btn-primary" style="flex:1" data-act="player-next">' +
          (next ? 'Next' : 'Finish') + icon('arrow', 18) + '</button>' +
      '</div>' +
      '<button class="btn btn-quiet" data-act="player-finish">Finish early</button>' +
    '</div>';
  }

  function fmt(seconds) {
    const s = Math.max(0, Math.round(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + String(r).padStart(2, '0');
  }

  return {
    esc, shortDate, brand, avatar, tabbar, icon,
    onboarding, today, trail, log, you, player, fmt
  };
})();
