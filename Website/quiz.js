const root = 'assets/client/card-components/Icons/Factions/';
const factions = [
  [
    'Parallax',
    'The Parallax Institute',
    'Blue',
    '#3adcf2',
    'You seek understanding before action. Your instinct is to record what cannot agree and turn observation and preparation into overwhelming advantage.',
    'Insight, Forecast, Displace, card draw and Knowledge scaling.'
  ],
  [
    'Primordial Strain',
    'The Primordial Strain',
    'Green',
    '#3cd97c',
    'You value resilience and transformation. Rather than preserve fragile boundaries, you adapt to whatever the world demands.',
    'Adapt, Harvest, Transform, Regenerate and Killer combat.'
  ],
  [
    'Hollow Covenant',
    'The Hollow Covenant',
    'Purple',
    '#bc72ff',
    'You recognise that a promise survives its speaker. You favour binding bargains, deliberate sacrifices and finding power where others see only loss.',
    'Deadly, Drain, Debt, Lien, Forecast and death triggers.'
  ],
  [
    'Ash Front',
    'The Ash Front',
    'Red',
    '#ff5a47',
    'You favour decisive collective defiance over waiting for permission. You are drawn to initiative, improvisation and breaking entrenched power.',
    'Blitz, Shrapnel, Impulse play, direct damage Actions and Debt.'
  ],
  [
    'Pale Court',
    'The Pale Court',
    'Yellow',
    '#f8b83a',
    'You value continuity and sunset-forged sanctuary. You prefer disciplined Edicts, proactive Oaths, and ward-grids uniting ancient lineages to withstand chaos and control the pace.',
    'Edict, Oath, Ward, Seal, Cancel and Forecast.'
  ]
];
const questions = [
  [
    'An unexplained phenomenon appears in your city. What is your first instinct?',
    'Investigate it and record every discrepancy.',
    'Learn how to survive and adapt to it.',
    'Discover what it offers and what obligation it demands in return.',
    'Act before private institutions can monopolise it.',
    'Contain the perimeter and protect the civilians nearby.'
  ],
  [
    'What makes a community strongest?',
    'Its willingness to question what it assumes it knows.',
    'Its ability to evolve and shelter its own under pressure.',
    'Its recognition that every privilege carries a binding obligation.',
    'Its freedom to challenge imposed authority.',
    'Its ability to coordinate reliable protection and continuity.'
  ],
  [
    'Your plan fails unexpectedly. What do you do?',
    'Analyse the failure and revise my assumptions.',
    'Change my approach to fit the new conditions.',
    'Accept the loss and salvage something valuable from it.',
    'Seize the initiative with a bold alternative.',
    'Stabilise the perimeter and rebuild a reliable plan.'
  ],
  [
    'Which compromise would you find most difficult?',
    'Leaving important questions unanswered.',
    'Refusing to change even when survival demands it.',
    'Expecting benefits without accepting their costs.',
    'Accepting an unjust system for the sake of convenience.',
    'Allowing preventable chaos to threaten ordinary people.'
  ],
  [
    'In a card game, what kind of victory feels most satisfying?',
    'A carefully assembled engine producing overwhelming value.',
    'A resilient unit evolving into an unstoppable threat.',
    'Turning calculated sacrifices and Debt into a winning advantage.',
    'A decisive offensive before the opponent can recover.',
    'Enforcing Edicts behind Wards and fulfilling proactive Oaths to dominate the board.'
  ],
  [
    'Your opponent has the advantage. What is your preferred response?',
    'Draw into more options and prepare a decisive comeback.',
    'Strengthen surviving units and force favourable trades.',
    'Exchange resources until their advantage disappears.',
    'Find an opening and force them onto the defensive.',
    'Protect key units, Seal threats and interrupt their strongest plays.'
  ],
  [
    'Which principle would guide your future?',
    'Record what cannot agree.',
    'No body is owed to anyone.',
    'A promise survives its speaker.',
    'Nothing built above us without us.',
    'Continuity is care.'
  ]
];
const stage = document.querySelector('#stage'),
  progress = document.querySelector('#progress'),
  back = document.querySelector('#back'),
  next = document.querySelector('#next');
let step = 0,
  answers = Array(7).fill(null),
  done = false;
const orders = questions.map((_, i) => [0, 1, 2, 3, 4].sort((a, b) => ((a * 3 + i * 2) % 5) - ((b * 3 + i * 2) % 5)));
document.querySelector('#marks').innerHTML = factions.map(f => `<img src="${root}${f[2]}.png" alt="${f[0]}">`).join('');
function render() {
  done = false;
  progress.innerHTML = `<div class="quiz-status">Question ${step + 1} / ${questions.length}</div><div class="quiz-progress"><span style="width:${((step + 1) / 7) * 100}%"></span></div>`;
  stage.innerHTML = `<h2 id="question">${questions[step][0]}</h2><fieldset class="quiz-options" aria-labelledby="question">${orders[step]
    .map(
      i =>
        `<label class="quiz-option"><input type="radio" name="answer" value="${i}" ${answers[step] === i ? 'checked' : ''}><span>${questions[step][i + 1]}</span></label>`
    )
    .join('')}</fieldset>`;
  back.disabled = step === 0;
  next.disabled = answers[step] === null;
  next.textContent = step === 6 ? 'Reveal my faction' : 'Continue';
  stage.querySelectorAll('input').forEach(el =>
    el.addEventListener('change', () => {
      answers[step] = Number(el.value);
      next.disabled = false;
    })
  );
}
function result() {
  done = true;
  const scores = factions.map((_, i) => answers.filter(a => a === i).length);
  const max = Math.max(...scores);
  const tied = scores.map((n, i) => (n === max ? i : -1)).filter(i => i >= 0);
  const winner = tied.includes(answers[6]) ? answers[6] : [...answers].reverse().find(a => tied.includes(a));
  const f = factions[winner];
  progress.innerHTML = '<div class="quiz-status">Assessment complete / 007</div><div class="quiz-progress"><span style="width:100%"></span></div>';
  stage.innerHTML = `<div class="quiz-result" style="--accent:${f[3]}"><img src="${root}${f[2]}.png" alt=""><div class="quiz-status">Your faction affinity</div><h2>${f[1]}</h2><p>${f[4]}</p><p><strong>On the battlefield:</strong> ${f[5]}</p>${tied.length > 1 ? `<p>Shared highest affinity: ${tied.map(i => factions[i][0]).join(', ')}. Your later preferences break the tie.</p>` : ''}<h3>Affinity profile</h3>${scores
    .map(
      (n, i) =>
        `<div class="quiz-score" style="--accent:${factions[i][3]}"><span>${factions[i][0]}</span><i><span style="width:${(n / 7) * 100}%"></span></i><span>${n}/7</span></div>`
    )
    .join('')}<a class="button button-primary" href="factions.html#${['parallax', 'strain', 'covenant', 'ash', 'pale-court'][winner]}">Explore your faction</a><a class="button button-quiet" href="cards.html?faction=${f[2].toUpperCase()}#cards">View cards</a><p class="quiz-small">A fictional affinity quiz, not a psychological assessment.</p></div>`;
  back.disabled = false;
  next.disabled = false;
  next.textContent = 'Retake quiz';
}
back.addEventListener('click', () => {
  if (done) {
    step = 6;
    render();
  } else if (step > 0) {
    step--;
    render();
  }
});
next.addEventListener('click', () => {
  if (done) {
    answers.fill(null);
    step = 0;
    render();
    return;
  }
  if (answers[step] === null) return;
  if (step === 6) result();
  else {
    step++;
    render();
  }
});
if (!window.__omenSiteChromeInit) {
  document.querySelector('#menu-toggle')?.addEventListener('click', () => {
    const n = document.querySelector('.nav-links');
    document.querySelector('#menu-toggle').setAttribute('aria-expanded', String(n.classList.toggle('is-open')));
  });
  if (document.querySelector('#year')) document.querySelector('#year').textContent = new Date().getFullYear();
}
render();
