/* ==========================================================================
   app.js — boot, routing, events, the session player.
   Everything the user touches goes through one click listener with data-act
   attributes. Screens are strings from ui.js; this file decides what is on
   screen and what a tap means.
   ========================================================================== */

(function () {
  'use strict';

  const screenEl = document.getElementById('screen');
  const tabbarEl = document.getElementById('tabbar');
  const overlayEl = document.getElementById('overlay');
  const sheetEl = document.getElementById('sheet');
  const sheetCardEl = document.getElementById('sheetCard');
  const toastEl = document.getElementById('toast');

  let onboardingStep = 0;
  let draft = {};
  let replanMode = false;
  let pendingJoin = null;
  let pendingRelay = null;
  let player = null;
  let toastTimer = null;

  /* --- Boot -------------------------------------------------------------- */

  function boot() {
    const params = new URLSearchParams(location.search);
    if (params.get('join')) pendingJoin = Roam.crew.decode(params.get('join'));
    if (params.get('relay')) pendingRelay = Roam.crew.decode(params.get('relay'));

    const state = Roam.state.get();

    if (pendingJoin || pendingRelay) handleIncoming();

    if (!state.onboarded) {
      draft = {};
      onboardingStep = 0;
      renderOnboarding();
    } else {
      render();
    }

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', placeTrail);
  }

  function handleIncoming() {
    const state = Roam.state.get();
    if (!state.onboarded) return; // applied after onboarding instead
    if (pendingJoin) {
      const res = Roam.crew.applyInvite(pendingJoin);
      if (res.ok) {
        toast(res.added ? res.added.name + ' joined ' + res.crew : 'You are on ' + res.crew);
      } else {
        toast(res.reason || 'That invite did not work.');
      }
      pendingJoin = null;
      history.replaceState(null, '', location.pathname);
    }
    if (pendingRelay) {
      if (!state.crew.id) state.crew.id = pendingRelay.c;
      const res = Roam.crew.applyRelay(pendingRelay);
      toast(res.ok ? res.member.name + ' is now at ' + res.metres + ' m' : (res.reason || 'That update did not work.'));
      pendingRelay = null;
      history.replaceState(null, '', location.pathname);
    }
  }

  /* --- Rendering --------------------------------------------------------- */

  function render() {
    const state = Roam.state.get();
    const tab = state.ui.tab || 'today';
    let html = '';
    if (tab === 'today') html = Roam.ui.today(state);
    else if (tab === 'trail') html = Roam.ui.trail(state);
    else if (tab === 'log') html = Roam.ui.log(state);
    else html = Roam.ui.you(state);

    screenEl.innerHTML = '<div class="screen-enter">' + html + '</div>';
    tabbarEl.style.display = 'flex';
    tabbarEl.innerHTML = Roam.ui.tabbar(tab);
    screenEl.scrollTop = 0;
    placeTrail();
  }

  function renderOnboarding() {
    const state = Roam.state.get();
    screenEl.innerHTML = '<div class="onboard">' + Roam.ui.onboarding(state, onboardingStep, draft) + '</div>';
    tabbarEl.style.display = 'none';
    const input = document.getElementById('nameInput');
    if (input) input.focus({ preventScroll: true });
  }

  function setTab(tab) {
    const state = Roam.state.get();
    state.ui.tab = tab;
    Roam.state.save();
    render();
  }

  /* --- Trail drawing -----------------------------------------------------
     Markers sit on the real path, measured with getTotalLength, so the route
     and the numbers can never disagree. */

  function placeTrail() {
    const base = document.getElementById('trailBase');
    const progress = document.getElementById('trailProgress');
    const markers = document.getElementById('trailMarkers');
    if (!base || !progress || !markers) return;

    const len = base.getTotalLength();
    const crew = Roam.crew.summary();
    const route = Roam.data.MILESTONES[Roam.data.MILESTONES.length - 1].at;
    const frac = Math.min(1, crew.metres / route);

    progress.setAttribute('stroke-dasharray', (len * frac) + ' ' + len);

    let html = '';
    Roam.data.MILESTONES.forEach(function (m) {
      const p = base.getPointAtLength(len * Math.min(1, m.at / route));
      const done = crew.metres >= m.at;
      html += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="' +
        (done ? '#B7FF00' : '#0E1410') + '" stroke="' + (done ? '#B7FF00' : 'rgba(255,255,255,0.28)') +
        '" stroke-width="1.6"/>';
    });

    const here = base.getPointAtLength(len * frac);
    html += '<circle cx="' + here.x.toFixed(1) + '" cy="' + here.y.toFixed(1) +
      '" r="10" fill="rgba(183,255,0,0.20)" filter="url(#glowDot)"/>' +
      '<circle cx="' + here.x.toFixed(1) + '" cy="' + here.y.toFixed(1) + '" r="5" fill="#B7FF00"/>';

    markers.innerHTML = html;
  }

  /* --- Session player ---------------------------------------------------- */

  function startSession(plan) {
    player = {
      session: plan,
      index: 0,
      remaining: plan.moves[0].sec,
      elapsed: 0,
      paused: false,
      timer: null
    };
    drawPlayer();
    tick();
  }

  function drawPlayer() {
    overlayEl.classList.add('open');
    overlayEl.innerHTML = Roam.ui.player(player.session, player.index, player.remaining, player.paused);
  }

  function tick() {
    if (!player) return;
    clearInterval(player.timer);
    player.timer = setInterval(function () {
      if (!player || player.paused) return;
      player.remaining -= 1;
      player.elapsed += 1;
      paintClock();
      if (player.remaining <= 0) advance(true);
    }, 1000);
  }

  function paintClock() {
    const t = overlayEl.querySelector('.ring-time .t');
    const circle = overlayEl.querySelectorAll('circle')[1];
    if (!t || !circle) return;
    t.textContent = Roam.ui.fmt(player.remaining);
    const total = player.session.seconds;
    const pct = Math.min(1, player.elapsed / total);
    const c = 2 * Math.PI * 112;
    circle.setAttribute('stroke-dashoffset', String(c * (1 - pct)));
  }

  function advance(auto) {
    if (!player) return;
    const move = player.session.moves[player.index];
    if (auto) player.elapsed += 0; // seconds already counted by the tick
    if (player.index < player.session.moves.length - 1) {
      player.index += 1;
      player.remaining = player.session.moves[player.index].sec;
      drawPlayer();
    } else {
      complete();
    }
  }

  function complete() {
    if (!player) return;
    clearInterval(player.timer);
    const doneSeconds = Math.max(1, player.elapsed);
    const minutes = Math.max(1, Math.round(doneSeconds / 60));
    const title = player.session.title;
    player = null;
    overlayEl.classList.remove('open');
    overlayEl.innerHTML = '';
    logAndCelebrate(title, minutes);
  }

  /* One place that records a session, unlocks postcards and celebrates it.
     The timer and the "I already moved" path both come through here. */
  function logAndCelebrate(title, minutes) {
    const metres = minutes * Roam.data.METRES_PER_MINUTE;
    Roam.state.addSession({ title: title, sessionId: 'logged', minutes: minutes, metres: metres, moves: 0 });
    const unlocked = Roam.state.unlockMilestones();
    const crew = Roam.crew.summary();
    showCelebration({ minutes: minutes, metres: metres, title: title, crew: crew, unlocked: unlocked });
    render();
  }

  function closePlayer() {
    if (player) clearInterval(player.timer);
    player = null;
    overlayEl.classList.remove('open');
    overlayEl.innerHTML = '';
  }

  /* --- Sheets ------------------------------------------------------------ */

  function showSheet(html) {
    sheetCardEl.innerHTML = html;
    sheetEl.classList.add('open');
  }

  function closeSheet() {
    sheetEl.classList.remove('open');
    sheetCardEl.innerHTML = '';
  }

  function showCelebration(info) {
    const line = info.unlocked.length
      ? 'New postcard unlocked: ' + info.unlocked[info.unlocked.length - 1].name + '.'
      : (info.crew.atEnd ? 'The crew finished the route.' : info.crew.remaining + ' m to ' + info.crew.next.name + '.');
    showSheet(
      '<div class="sheet-grab"></div>' +
      '<span class="eyebrow">Session done</span>' +
      '<div class="sp-12"></div>' +
      '<div class="celebrate">+' + info.metres + ' m<br>for the crew</div>' +
      '<div class="sp-12"></div>' +
      '<p class="lede">' + Roam.ui.esc(info.title) + ' \u00b7 ' + info.minutes + ' min. ' + Roam.ui.esc(line) + '</p>' +
      '<div class="sp-20"></div>' +
      '<button class="btn btn-primary" data-act="postcard" data-kind="session" data-metres="' + info.metres + '">' +
        Roam.ui.icon('share', 18) + 'Send the crew a postcard</button>' +
      '<div class="sp-8"></div>' +
      '<button class="btn btn-quiet" data-act="sheet-close">Done</button>'
    );
  }

  function showInvite() {
    const url = Roam.crew.inviteUrl();
    showSheet(
      '<div class="sheet-grab"></div>' +
      '<h2>Invite the crew</h2>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">Send this link. They open it, tap once, and they are on the same trail. No account, no ' +
      'install, no app store.</p>' +
      '<div class="sp-14"></div>' +
      '<div class="copy-box">' + Roam.ui.esc(url) + '</div>' +
      '<div class="sp-12"></div>' +
      '<button class="btn btn-primary" data-act="copy" data-text="' + Roam.ui.esc(url) + '">Copy link</button>' +
      '<div class="sp-8"></div>' +
      '<button class="btn btn-quiet" data-act="sheet-close">Close</button>' +
      '<div class="sp-8"></div>' +
      '<p class="small" style="font-size:12px">Or give them the crew code: <b>' + Roam.ui.esc(Roam.state.get().crew.id) + '</b></p>'
    );
  }

  function showRelay() {
    const url = Roam.crew.relayUrl();
    showSheet(
      '<div class="sheet-grab"></div>' +
      '<h2>Send your update</h2>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">Post this link in the group chat. When a crewmate opens it, your distance lands on their ' +
      'trail. That is how the crew stays in sync without a server.</p>' +
      '<div class="sp-14"></div>' +
      '<div class="copy-box">' + Roam.ui.esc(url) + '</div>' +
      '<div class="sp-12"></div>' +
      '<button class="btn btn-primary" data-act="copy" data-text="' + Roam.ui.esc(url) + '">Copy update link</button>' +
      '<div class="sp-8"></div>' +
      '<button class="btn btn-quiet" data-act="sheet-close">Close</button>'
    );
  }

  function showSkip() {
    const line = Roam.data.SKIPS[Math.floor(Math.random() * Roam.data.SKIPS.length)];
    showSheet(
      '<div class="sheet-grab"></div>' +
      '<h2>' + Roam.ui.esc(line) + '</h2>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">Nothing resets and nobody loses their place. If you want to move anyway, two minutes ' +
      'still counts for the crew.</p>' +
      '<div class="sp-20"></div>' +
      '<button class="btn btn-primary" data-act="start-tiny">Two minutes</button>' +
      '<div class="sp-8"></div>' +
      '<button class="btn btn-quiet" data-act="sheet-close">Take today off</button>'
    );
  }

  function showManualLog() {
    showSheet(
      '<div class="sheet-grab"></div>' +
      '<h2>Already moved today?</h2>' +
      '<div class="sp-8"></div>' +
      '<p class="lede">A walk, a swim, a game. No timer, no tracking. It still counts for the crew.</p>' +
      '<div class="sp-16"></div>' +
      '<div class="btn-row">' +
        [5, 10, 20].map(function (m) {
          return '<button class="btn btn-secondary" data-act="log-minutes" data-min="' + m + '">' + m + ' min</button>';
        }).join('') +
      '</div>' +
      '<div class="sp-8"></div>' +
      '<button class="btn btn-quiet" data-act="sheet-close">Close</button>'
    );
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function copy(text, okMessage) {
    const done = function () { toast(okMessage || 'Copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); done(); } catch (err) { toast('Copy failed. Select the link instead.'); }
    document.body.removeChild(area);
  }

  /* --- Onboarding flow --------------------------------------------------- */

  function onboardingNext() {
    const state = Roam.state.get();

    if (onboardingStep === 5) {
      const nameInput = document.getElementById('nameInput');
      const crewInput = document.getElementById('crewInput');
      draft.name = (nameInput && nameInput.value.trim()) || 'You';
      draft.crewName = (crewInput && crewInput.value.trim()) || '';
    }

    if (onboardingStep < 6) {
      onboardingStep += 1;
      if (onboardingStep === 6) {
        /* stage the answers so the reveal screen can read the real plan */
        Roam.state.updateProfile({
          name: draft.name || 'You',
          goal: draft.goal || 'feel',
          time: Number(draft.time) || 10,
          gear: draft.gear || 'none',
          level: draft.level || 'new'
        });
      }
      renderOnboarding();
    }
  }

  function finishOnboarding(startNow) {
    const state = Roam.state.get();
    if (draft.crewName) state.crew.name = draft.crewName;
    Roam.state.completeOnboarding({
      name: draft.name || 'You',
      goal: draft.goal || 'feel',
      time: Number(draft.time) || 10,
      gear: draft.gear || 'none',
      level: draft.level || 'new'
    });

    if (pendingJoin) {
      const res = Roam.crew.applyInvite(pendingJoin);
      if (res.ok) toast('You joined ' + res.crew);
      pendingJoin = null;
      history.replaceState(null, '', location.pathname);
    } else {
      Roam.state.seedDemoCrew();
    }

    if (replanMode) {
      replanMode = false;
      state.ui.tab = 'you';
      render();
      toast('Plan updated');
      return;
    }

    state.ui.tab = 'today';
    Roam.state.save();
    render();

    if (startNow) {
      startSession(Roam.plan.forToday(Roam.state.get().profile));
    }
  }

  /* --- Events ------------------------------------------------------------ */

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');

    if (act === 'tab') { closeSheet(); setTab(el.getAttribute('data-tab')); return; }

    if (act === 'ob-choice') {
      const field = el.parentElement.getAttribute('data-key');
      const value = el.getAttribute('data-key');
      draft[field] = field === 'time' ? Number(value) : value;
      renderOnboarding();
      return;
    }

    if (act === 'ob-next') { onboardingNext(); return; }

    if (act === 'ob-back') {
      if (onboardingStep > 0) { onboardingStep -= 1; renderOnboarding(); }
      return;
    }

    if (act === 'ob-finish') { finishOnboarding(true); return; }
    if (act === 'ob-finish-quiet') { finishOnboarding(false); return; }

    if (act === 'start') { startSession(Roam.plan.forToday(Roam.state.get().profile)); return; }
    if (act === 'start-tiny') { closeSheet(); startSession(Roam.plan.sessionById('two-minute')); return; }
    if (act === 'skip') { Roam.state.addSkip(); showSkip(); return; }
    if (act === 'log-manual') { showManualLog(); return; }
    if (act === 'log-minutes') {
      const mins = Number(el.getAttribute('data-min')) || 10;
      closeSheet();
      logAndCelebrate('Walk & Talk', mins);
      return;
    }

    if (act === 'player-close') { closePlayer(); return; }
    if (act === 'player-pause') { player.paused = !player.paused; drawPlayer(); return; }
    if (act === 'player-next') { advance(false); return; }
    if (act === 'player-finish') { complete(); return; }

    if (act === 'cheer') {
      const id = el.getAttribute('data-member');
      const member = Roam.state.get().crew.members.find(function (m) { return m.id === id; });
      if (!member) return;
      if (Roam.state.hasCheeredToday(id)) { toast('You already cheered ' + member.name.split(' ')[0] + ' today.'); return; }
      Roam.state.addCheer(id);
      toast('Cheer sent to ' + member.name.split(' ')[0] + '.');
      render();
      return;
    }

    if (act === 'invite') { showInvite(); return; }
    if (act === 'relay') { showRelay(); return; }
    if (act === 'copy') { copy(el.getAttribute('data-text')); return; }
    if (act === 'sheet-close') { closeSheet(); return; }

    if (act === 'postcard') {
      const crew = Roam.crew.summary();
      const isSession = el.getAttribute('data-kind') === 'session';
      const big = isSession ? '+' + (el.getAttribute('data-metres') || 0) + ' m' : crew.metres + ' m';
      Roam.crew.sharePostcard({
        eyebrow: isSession ? 'Just moved' : 'Postcard unlocked',
        crew: Roam.state.get().crew.name,
        big: big,
        bigLabel: isSession ? 'moved the crew forward' : 'walked together',
        headline: isSession ? 'Every rep moves you forward.' : (el.getAttribute('data-name') || 'Milestone reached'),
        line: isSession
          ? 'Crew is ' + (crew.atEnd ? 'at the end of the route.' : crew.remaining + ' m from ' + crew.next.name + '.')
          : (Roam.data.MILESTONES.find(function (m) { return m.name === el.getAttribute('data-name'); }) || {}).line,
        shareText: 'Every rep moves you forward.'
      }).then(function () { toast('Postcard ready'); });
      closeSheet();
      return;
    }

    if (act === 'replan') {
      replanMode = true;
      onboardingStep = 1;
      const p = Roam.state.get().profile;
      draft = { goal: p.goal, time: p.time, gear: p.gear, level: p.level, name: p.name, crewName: Roam.state.get().crew.name };
      renderOnboarding();
      return;
    }

    if (act === 'clear-demo') {
      Roam.state.clearDemoCrew();
      toast('Demo members cleared');
      render();
      return;
    }

    if (act === 'reset') {
      Roam.state.reset();
      onboardingStep = 0;
      draft = {};
      renderOnboarding();
      return;
    }
  }

  function onKey(event) {
    if (event.key === 'Escape') {
      if (sheetEl.classList.contains('open')) closeSheet();
      else if (player) closePlayer();
    }
    if (event.key === 'Enter' && onboardingStep === 5) onboardingNext();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
