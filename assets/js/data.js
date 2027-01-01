/* ==========================================================================
   data.js — all the content in one place.
   Sessions, onboarding options, trail milestones and the copy that frames them.
   No logic here on purpose: this file is the product's voice.
   ========================================================================== */

window.Roam = window.Roam || {};

Roam.data = (function () {
  'use strict';

  /* --- Onboarding answers -------------------------------------------------
     Each answer stores a short key. The plan engine reads those keys. */

  const GOALS = [
    { key: 'feel', label: 'Feel better day to day', hint: 'Energy, sleep, less stiffness' },
    { key: 'strong', label: 'Get a bit stronger', hint: 'Reps you can actually do' },
    { key: 'restart', label: 'Stop starting over', hint: 'Build something that lasts' },
    { key: 'friends', label: 'Keep up with my friends', hint: 'Move together, not alone' }
  ];

  const TIMES = [
    { key: 5, label: '5 min', hint: 'A coffee break' },
    { key: 10, label: '10 min', hint: 'One episode' },
    { key: 20, label: '20 min', hint: 'A real session' }
  ];

  const GEAR = [
    { key: 'none', label: 'Just me', hint: 'Floor and a wall' },
    { key: 'mat', label: 'A mat', hint: 'Some space at home' },
    { key: 'dumbbells', label: 'Dumbbells', hint: 'Two light weights' },
    { key: 'gym', label: 'Gym access', hint: 'Machines and weights' }
  ];

  const LEVELS = [
    { key: 'new', label: 'Haven\u2019t moved in a while', hint: 'Start from the very beginning' },
    { key: 'some', label: 'Off and on', hint: 'You\u2019ve done this before' },
    { key: 'trained', label: 'I train already', hint: 'Keep the habit, not the plan' }
  ];

  /* --- Session library ----------------------------------------------------
     Every move has a duration in seconds. A session's length is the sum of
     its moves, so the timer and the label can never drift apart.
     Beginner-safe by design: bodyweight, no max-effort work, no medical claims. */

  const SESSIONS = [
    {
      id: 'desk-reset',
      title: 'Desk Reset',
      gear: 'none',
      level: 'new',
      focus: 'Mobility',
      intro: 'Six minutes to undo a day of sitting. Nothing here needs a change of clothes.',
      moves: [
        { name: 'Shoulder rolls', amount: '45 sec', sec: 45, cue: 'Slow circles. Let the shoulders drop.' },
        { name: 'Standing march', amount: '45 sec', sec: 45, cue: 'Knees up, arms swinging. Keep it easy.' },
        { name: 'Chair squats', amount: '40 sec', sec: 40, cue: 'Sit back to the chair, stand tall.' },
        { name: 'Glute bridge', amount: '45 sec', sec: 45, cue: 'Push through the heels, squeeze at the top.' },
        { name: 'Dead bug', amount: '40 sec', sec: 40, cue: 'Back flat, opposite arm and leg away.' },
        { name: 'Calf raises', amount: '40 sec', sec: 40, cue: 'Up on the toes, down slow.' },
        { name: 'Breathe it out', amount: '40 sec', sec: 40, cue: 'In for four, out for six. That was the session.' }
      ]
    },
    {
      id: 'first-steps',
      title: 'First Steps',
      gear: 'none',
      level: 'new',
      focus: 'Full body',
      intro: 'The first session. Eight moves, all bodyweight, all easy to copy.',
      moves: [
        { name: 'March on the spot', amount: '45 sec', sec: 45, cue: 'Warm up the legs.' },
        { name: 'Bodyweight squats', amount: '45 sec', sec: 45, cue: 'Down as far as feels fine.' },
        { name: 'Wall push-ups', amount: '45 sec', sec: 45, cue: 'Hands on the wall, body in a line.' },
        { name: 'Glute bridge', amount: '45 sec', sec: 45, cue: 'Heels down, hips up.' },
        { name: 'Dead bug', amount: '40 sec', sec: 40, cue: 'Slow and steady beats fast.' },
        { name: 'Superman hold', amount: '40 sec', sec: 40, cue: 'Lift the chest a little, not a lot.' },
        { name: 'Side steps', amount: '40 sec', sec: 40, cue: 'Band optional. Stay low.' },
        { name: 'Breathe it out', amount: '40 sec', sec: 40, cue: 'You showed up. That was the whole job.' }
      ]
    },
    {
      id: 'walk-and-talk',
      title: 'Walk & Talk',
      gear: 'none',
      level: 'new',
      focus: 'Cardio',
      intro: 'A walk with a friend on the phone. The easiest session in the app, and often the best one.',
      moves: [
        { name: 'Walk out the door', amount: '2 min', sec: 120, cue: 'Easy pace. No destination needed.' },
        { name: 'Keep going', amount: '5 min', sec: 300, cue: 'Call someone. The walk goes faster.' },
        { name: 'Walk it home', amount: '2 min', sec: 120, cue: 'Slow down. Look around.' }
      ]
    },
    {
      id: 'mat-strength',
      title: 'Mat Strength',
      gear: 'mat',
      level: 'some',
      focus: 'Core and legs',
      intro: 'Ten minutes on the floor. Quiet, controlled, no jumping.',
      moves: [
        { name: 'Bird dog', amount: '45 sec', sec: 45, cue: 'Reach long, keep the hips level.' },
        { name: 'Knee plank', amount: '30 sec', sec: 30, cue: 'Straight line from knee to head.' },
        { name: 'Glute bridge', amount: '45 sec', sec: 45, cue: 'Pause at the top for one second.' },
        { name: 'Dead bug', amount: '45 sec', sec: 45, cue: 'Ribs down, back flat.' },
        { name: 'Side plank (knees)', amount: '30 sec each', sec: 60, cue: 'Switch sides halfway.' },
        { name: 'Squat hold', amount: '30 sec', sec: 30, cue: 'Sit into it, breathe.' },
        { name: 'Stretch and breathe', amount: '60 sec', sec: 60, cue: 'Whatever feels tight, stay there.' }
      ]
    },
    {
      id: 'dumbbell-basics',
      title: 'Dumbbell Basics',
      gear: 'dumbbells',
      level: 'some',
      focus: 'Strength',
      intro: 'Five lifts, two light dumbbells. Leave two reps in the tank on every set.',
      moves: [
        { name: 'Goblet squat', amount: '10 reps', sec: 60, cue: 'One weight at the chest.' },
        { name: 'Single-arm row', amount: '10 each side', sec: 75, cue: 'Elbow to the hip, no twisting.' },
        { name: 'Overhead press', amount: '8 reps', sec: 60, cue: 'Ribs down, press up.' },
        { name: 'Romanian deadlift', amount: '10 reps', sec: 60, cue: 'Hips back, back flat.' },
        { name: 'Farmer carry', amount: '45 sec', sec: 45, cue: 'Walk tall, shoulders back.' }
      ]
    },
    {
      id: 'gym-starter',
      title: 'Gym Starter',
      gear: 'gym',
      level: 'some',
      focus: 'Strength',
      intro: 'A first lap of the gym that does not need a plan or a coach. Five machines, in order.',
      moves: [
        { name: 'Treadmill warm-up', amount: '4 min', sec: 240, cue: 'Brisk walk. Find your machines.' },
        { name: 'Leg press', amount: '10 reps', sec: 90, cue: 'Light weight. Full range.' },
        { name: 'Lat pulldown', amount: '10 reps', sec: 90, cue: 'Pull to the chest, control it back.' },
        { name: 'Chest press machine', amount: '10 reps', sec: 90, cue: 'Elbows at 45 degrees.' },
        { name: 'Cable row', amount: '10 reps', sec: 90, cue: 'Squeeze the shoulder blades.' },
        { name: 'Walk it off', amount: '2 min', sec: 120, cue: 'You now know where everything is.' }
      ]
    },
    {
      id: 're-entry',
      title: 'Coming Back',
      gear: 'none',
      level: 'new',
      focus: 'Re-entry',
      intro: 'Four minutes, no catching up, no penalty. The point is to be here again.',
      moves: [
        { name: 'Shoulder rolls', amount: '40 sec', sec: 40, cue: 'Start where you are.' },
        { name: 'Standing march', amount: '40 sec', sec: 40, cue: 'Nothing to prove today.' },
        { name: 'Chair squats', amount: '40 sec', sec: 40, cue: 'Half range is fine.' },
        { name: 'Breathe it out', amount: '40 sec', sec: 40, cue: 'That counts. The crew moved.' }
      ]
    },
    {
      id: 'two-minute',
      title: 'Two Minutes',
      gear: 'none',
      level: 'new',
      focus: 'Tiny',
      intro: 'For the days that got away from you. Two minutes still moves the crew.',
      moves: [
        { name: 'March on the spot', amount: '60 sec', sec: 60, cue: 'That is the whole thing.' },
        { name: 'Breathe and stretch', amount: '60 sec', sec: 60, cue: 'Done. Go live your day.' }
      ]
    }
  ];

  /* --- The trail ----------------------------------------------------------
     The crew walks one route together. Milestones unlock postcards.
     Distances are in metres. 1 logged minute = 10 m. */

  const METRES_PER_MINUTE = 10;

  const MILESTONES = [
    { at: 0, name: 'Base Camp', line: 'Everyone starts here. The route is yours.' },
    { at: 400, name: 'The Pines', line: 'You kept going past the first excuse.' },
    { at: 900, name: 'River Crossing', line: 'Half the crew showed up this week. That is the trick.' },
    { at: 1500, name: 'Night Market', line: 'Small sessions, added up, get you somewhere.' },
    { at: 2200, name: 'The Ridge', line: 'You came back after a gap. This is that moment.' },
    { at: 3000, name: 'Lake Vela', line: 'End of the route. Pick the next one together.' }
  ];

  const CARD_LINES = [
    'Every rep moves you forward.',
    'Showing up is the whole plan.',
    'The crew waits. Nobody gets left behind.',
    'A short one still counts.',
    'Back after a break? That is the hardest rep.'
  ];

  /* --- Copy --------------------------------------------------------------- */

  const SKIPS = [
    'No problem. The crew is still here.',
    'Rest is part of it. Two minutes tomorrow?',
    'Noted. Nothing resets.'
  ];

  return {
    GOALS, TIMES, GEAR, LEVELS, SESSIONS, METRES_PER_MINUTE, MILESTONES, CARD_LINES, SKIPS
  };
})();
