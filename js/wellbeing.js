// Wellbeing page tools: check-in, breathing pacer, wellbeing wheel and habit week.
(function () {
  const el = (id) => document.getElementById(id);

  function fillSlider(input) {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }

  function renderSteps(listId, steps) {
    const list = el(listId);
    list.innerHTML = "";
    steps.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      list.appendChild(li);
    });
  }

  /* ---------- 1. What do I need right now? ---------- */
  const needIds = ["w-energy", "w-stress", "w-sleep", "w-fuel", "w-social", "w-time"];
  const needScale = {
    "w-energy": ["Exhausted", "Exhausted", "Very low", "Low", "Low", "Okay", "Okay", "Good", "Good", "High", "Full of energy"],
    "w-stress": ["Calm", "Calm", "Relaxed", "Relaxed", "A little tense", "A little tense", "Stressed", "Stressed", "Very stressed", "Overwhelmed", "Overwhelmed"],
    "w-sleep": ["Barely slept", "Poorly", "Poorly", "Restless", "Restless", "Okay", "Okay", "Well", "Well", "Very well", "Very well"],
    "w-fuel": ["Just now", "Just now", "Under an hour", "Under an hour", "1–2 hours", "1–2 hours", "2–3 hours", "3–4 hours", "4+ hours", "Hours ago", "Hours ago"],
    "w-social": ["Need space", "Need space", "Prefer quiet", "Prefer quiet", "Either way", "Either way", "Some company", "Some company", "Want company", "Want company", "Want company"],
    "w-time": ["5 minutes", "5 minutes", "10 minutes", "15 minutes", "20 minutes", "30 minutes", "30 minutes", "45 minutes", "An hour", "An hour or more", "An hour or more"],
  };

  const needOutcomes = {
    refuel: {
      title: "Refuel",
      summary: "It's been a while since you ate or drank. Low fuel can feel like low mood or stress, so start here before anything else.",
      quick: ["Drink a full glass of water.", "Grab a snack with some protein, like nuts, yogurt or cheese."],
      long: ["Make a proper meal and eat it away from screens.", "Refill a water bottle to keep nearby for the rest of the day."],
    },
    rest: {
      title: "Rest",
      summary: "Your body is running low after a rough night. Pushing through tends to cost more later, so give yourself permission to recharge.",
      quick: ["Close your eyes for five minutes, somewhere quiet.", "Lie down with your legs up the wall and breathe slowly."],
      long: ["Take a 20-minute nap. Set an alarm so you don't oversleep.", "Plan an earlier, screen-free bedtime tonight."],
    },
    calm: {
      title: "Calm your mind",
      summary: "Stress is running high right now. A few minutes of slowing down can lower the volume before you take on anything else.",
      quick: ["Try the breathing pacer below for 1–3 minutes.", "Write down the three things worrying you most, then set the list aside."],
      long: ["Take a slow walk without your phone.", "Do a guided meditation, a warm shower, or some gentle stretching."],
    },
    outside: {
      title: "Get outside",
      summary: "You're a bit low on energy and carrying some tension. Fresh air and daylight are one of the quickest resets.",
      quick: ["Step outside and take ten slow breaths.", "Stand by a window and look at something far away."],
      long: ["Go for a walk around the block or to a nearby park.", "Sit outside with a drink and no agenda."],
    },
    connect: {
      title: "Reach out to someone",
      summary: "You've got social energy to spare. Connecting with someone can lift your mood and theirs.",
      quick: ["Send a message to a friend you've been meaning to talk to.", "Share something that made you smile today."],
      long: ["Call or video chat with someone you miss.", "Invite someone for a coffee, walk or meal."],
    },
    move: {
      title: "Move your body",
      summary: "You've got energy to use. Moving now can sharpen your focus and help you sleep better tonight.",
      quick: ["Do a few minutes of stretching or a short dance to one song.", "Take the stairs or walk while you take a call."],
      long: ["Go for a run, bike ride or workout class.", "Play a sport or try a new walking route."],
    },
    enjoy: {
      title: "Do something you enjoy",
      summary: "You're in a steady place. This is a good moment for something that's just for you.",
      quick: ["Listen to a favourite song or podcast episode.", "Doodle, read a few pages, or step outside for a moment."],
      long: ["Spend time on a hobby you've been putting off.", "Cook, create, play or explore something new."],
    },
  };

  function updateNeed() {
    const v = {};
    needIds.forEach((id) => {
      const input = el(id);
      v[id] = Number(input.value);
      el(id + "-value").textContent = needScale[id][v[id]];
      fillSlider(input);
    });
    const energy = v["w-energy"], stress = v["w-stress"], sleep = v["w-sleep"], fuel = v["w-fuel"], social = v["w-social"], time = v["w-time"];

    let key;
    if (fuel >= 7) key = "refuel";
    else if (sleep <= 3 && energy <= 4) key = "rest";
    else if (stress >= 7) key = "calm";
    else if (energy <= 4 && stress >= 4) key = "outside";
    else if (energy <= 3) key = "rest";
    else if (social >= 7) key = "connect";
    else if (energy >= 6) key = "move";
    else key = "enjoy";

    const o = needOutcomes[key];
    el("need-title").textContent = o.title;
    el("need-summary").textContent = o.summary;

    // Overall "tank" level: energy, sleep, calm and fuel together
    const tank = (energy + sleep + (10 - stress) + (10 - fuel)) / 4;
    el("need-meter").style.width = Math.max(4, tank * 10) + "%";
    el("need-caption").textContent =
      (tank >= 7 ? "Tank feels full" : tank >= 4.5 ? "Tank half full" : "Running on low") + " · " + needScale["w-time"][time] + " available";

    const steps = (time <= 3 ? o.quick : o.long.concat(o.quick.slice(0, 1))).slice();
    if (key !== "refuel" && fuel >= 5) steps.push("Have some water too. It's been a little while.");
    if (key !== "calm" && stress >= 6) steps.push("Stress is creeping up, so the breathing pacer below may help as well.");
    if (key !== "rest" && sleep <= 3) steps.push("You slept poorly, so go easy on yourself and aim for an earlier night.");
    renderSteps("need-steps", steps);
  }
  needIds.forEach((id) => el(id).addEventListener("input", updateNeed));
  updateNeed();

  /* ---------- 2. Breathing pacer ---------- */
  const circle = el("breathe-circle");
  const phaseEl = el("breathe-phase");
  const countEl = el("breathe-count");
  const startBtn = el("breathe-start");
  const remainingEl = el("breathe-remaining");
  let timers = [];
  let running = false;
  let endAt = 0;

  const fmtTime = (s) => Math.floor(s / 60) + ":" + String(Math.max(0, Math.floor(s % 60))).padStart(2, "0");
  const clearTimers = () => {
    timers.forEach((t) => clearTimeout(t) || clearInterval(t));
    timers = [];
  };

  function setCircle(scale, seconds) {
    circle.style.transitionDuration = seconds + "s";
    circle.style.transform = "scale(" + scale + ")";
  }

  function stopBreathing(finished) {
    running = false;
    clearTimers();
    startBtn.textContent = "Start";
    setCircle(0.55, 1.5);
    phaseEl.textContent = finished ? "Well done. Notice how you feel." : "Ready when you are";
    countEl.textContent = "";
    remainingEl.textContent = "";
  }

  function runPhase(steps, i) {
    if (!running) return;
    if (Date.now() >= endAt) return stopBreathing(true);
    const step = steps[i % steps.length];
    if (step.secs === 0) return runPhase(steps, i + 1);
    phaseEl.textContent = step.label;
    setCircle(step.scale, step.secs);
    let left = step.secs;
    countEl.textContent = left;
    const tick = setInterval(() => {
      left -= 1;
      if (left > 0) countEl.textContent = left;
      remainingEl.textContent = fmtTime((endAt - Date.now()) / 1000) + " left";
    }, 1000);
    timers.push(tick);
    timers.push(
      setTimeout(() => {
        clearInterval(tick);
        runPhase(steps, i + 1);
      }, step.secs * 1000)
    );
  }

  startBtn.addEventListener("click", () => {
    if (running) return stopBreathing(false);
    const [inh, hold1, exh, hold2] = el("breathe-pattern").value.split(",").map(Number);
    const steps = [
      { label: "Breathe in", secs: inh, scale: 1 },
      { label: "Hold", secs: hold1, scale: 1 },
      { label: "Breathe out", secs: exh, scale: 0.55 },
      { label: "Hold", secs: hold2, scale: 0.55 },
    ];
    running = true;
    endAt = Date.now() + Number(el("breathe-length").value) * 1000;
    startBtn.textContent = "Stop";
    remainingEl.textContent = fmtTime(Number(el("breathe-length").value)) + " left";
    runPhase(steps, 0);
  });
  ["breathe-pattern", "breathe-length"].forEach((id) => el(id).addEventListener("change", () => running && stopBreathing(false)));
  setCircle(0.55, 0);

  /* ---------- 3. Wellbeing wheel ---------- */
  const wheelAreas = [
    { id: "wh-sleep", name: "Sleep", tip: "Pick a regular bedtime and put screens away 30 minutes before it." },
    { id: "wh-move", name: "Movement", tip: "Add a 10-minute walk to something you already do each day." },
    { id: "wh-food", name: "Food & water", tip: "Keep a water bottle with you and plan one balanced meal ahead." },
    { id: "wh-mood", name: "Mood", tip: "Note one good thing each evening, and talk to someone you trust if low moods stick around." },
    { id: "wh-stress", name: "Stress", tip: "Choose one worry you can act on this week and let the rest wait, or try the breathing pacer above." },
    { id: "wh-connect", name: "Connection", tip: "Reach out to one person this week, even with a short message." },
    { id: "wh-fun", name: "Hobbies & fun", tip: "Schedule 30 minutes this week for something you do just for fun." },
    { id: "wh-rest", name: "Rest", tip: "Protect one evening or afternoon with nothing planned." },
  ];
  const wheelWords = ["", "Very low", "Low", "Low", "Below average", "Okay", "Okay", "Good", "Good", "Great", "Full"];
  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs, text) => {
    const e = document.createElementNS(SVGNS, tag);
    Object.entries(attrs).forEach(([k, val]) => e.setAttribute(k, val));
    if (text !== undefined) e.textContent = text;
    return e;
  };

  function drawWheel(values) {
    const svg = el("wheel-svg");
    svg.innerHTML = "";
    const cx = 220, cy = 220, R = 150, n = values.length;
    const pt = (i, r) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    [2, 4, 6, 8, 10].forEach((lvl) => {
      const pts = values.map((_, i) => pt(i, (R * lvl) / 10).join(",")).join(" ");
      svg.appendChild(svgEl("polygon", { points: pts, class: "wheel-ring" + (lvl === 10 ? " outer" : "") }));
    });
    values.forEach((_, i) => {
      const [x, y] = pt(i, R);
      svg.appendChild(svgEl("line", { x1: cx, y1: cy, x2: x, y2: y, class: "wheel-spoke" }));
    });
    const shape = values.map((v, i) => pt(i, (R * v) / 10).join(",")).join(" ");
    svg.appendChild(svgEl("polygon", { points: shape, class: "wheel-shape" }));
    values.forEach((v, i) => {
      const [x, y] = pt(i, (R * v) / 10);
      svg.appendChild(svgEl("circle", { cx: x, cy: y, r: 5, class: "wheel-point" }));
      const [lx, ly] = pt(i, R + 30);
      const anchor = Math.abs(lx - cx) < 10 ? "middle" : lx > cx ? "start" : "end";
      const label = svgEl("text", { x: lx, y: ly + 4, "text-anchor": anchor, class: "wheel-label" }, wheelAreas[i].name);
      svg.appendChild(label);
      svg.appendChild(svgEl("text", { x: lx, y: ly + 19, "text-anchor": anchor, class: "wheel-score" }, v + "/10"));
    });
  }

  function updateWheel() {
    const values = wheelAreas.map((a) => {
      const input = el(a.id);
      const v = Number(input.value);
      el(a.id + "-value").textContent = v + " · " + wheelWords[v];
      fillSlider(input);
      return v;
    });
    drawWheel(values);
    const avg = values.reduce((t, v) => t + v, 0) / values.length;
    const ranked = wheelAreas.map((a, i) => ({ ...a, v: values[i] })).sort((a, b) => a.v - b.v);
    const lowest = ranked.slice(0, 2);
    const highest = ranked[ranked.length - 1];

    let title, summary;
    if (avg >= 7.5) {
      title = "You're thriving";
      summary = "Most areas feel full right now. Keep doing what's working, and check back when life gets busier.";
    } else if (avg >= 5) {
      title = "Mostly balanced";
      summary = "Things are in a fairly good place overall, with a couple of areas that could use some attention.";
    } else if (avg >= 4) {
      title = "Running a little low";
      summary = "Several areas are below where you'd like them. Small, steady changes in one or two areas can lift the rest.";
    } else {
      title = "Running on empty";
      summary = "A lot of areas feel low right now. Be gentle with yourself, start with one small step, and consider talking to someone you trust or a professional.";
    }
    if (ranked[0].v === ranked[ranked.length - 1].v) summary += " Your wheel is even all the way around.";
    el("wheel-title").textContent = title;
    el("wheel-summary").textContent = summary + " Average score: " + avg.toFixed(1) + " out of 10.";

    const steps = lowest.filter((a) => a.v < 8).map((a) => a.name + " (" + a.v + "/10): " + a.tip);
    if (highest.v >= 7) steps.push(highest.name + " is your strongest area (" + highest.v + "/10). Lean on it when other areas feel harder.");
    if (!steps.length) steps.push("Every area is in a good place. Keep protecting the habits that got you here.");
    renderSteps("wheel-steps", steps);
  }
  wheelAreas.forEach((a) => el(a.id).addEventListener("input", updateWheel));
  updateWheel();

  /* ---------- 4. Habit week ---------- */
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weekKey = "tbd-habits-" + monday.getFullYear() + "-" + (monday.getMonth() + 1) + "-" + monday.getDate();
  const NAMES_KEY = "tbd-habit-names";
  const defaults = ["Drink enough water", "10-minute walk", "Read for fun"];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const todayIdx = (today.getDay() + 6) % 7;

  const load = (k, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v || fallback;
    } catch (e) {
      return fallback;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* storage unavailable: the grid still works for this visit */
    }
  };

  let names = load(NAMES_KEY, defaults.slice());
  let ticks = load(weekKey, [[], [], []]);
  names = [0, 1, 2].map((i) => (typeof names[i] === "string" ? names[i] : defaults[i]));
  ticks = [0, 1, 2].map((i) => [0, 1, 2, 3, 4, 5, 6].map((d) => Boolean(ticks[i] && ticks[i][d])));

  function buildHabitTable() {
    const table = el("habit-table");
    table.innerHTML = "";
    const head = document.createElement("div");
    head.className = "habit-row habit-head";
    head.innerHTML = "<span>Habit</span>";
    days.forEach((d, i) => {
      const s = document.createElement("span");
      s.className = i === todayIdx ? "is-today" : "";
      s.innerHTML = "<strong></strong><small></small>";
      s.querySelector("strong").textContent = d.toLocaleDateString("en-US", { weekday: "short" });
      s.querySelector("small").textContent = d.getDate();
      head.appendChild(s);
    });
    table.appendChild(head);

    names.forEach((name, h) => {
      const row = document.createElement("div");
      row.className = "habit-row";
      const nameCell = document.createElement("span");
      nameCell.innerHTML = '<label class="visually-hidden">Habit name</label>';
      const input = document.createElement("input");
      input.type = "text";
      input.className = "text-input";
      input.maxLength = 30;
      input.placeholder = "Add a habit";
      input.value = name;
      input.setAttribute("aria-label", "Habit " + (h + 1) + " name");
      input.addEventListener("input", () => {
        names[h] = input.value;
        save(NAMES_KEY, names);
        updateHabits();
      });
      nameCell.appendChild(input);
      row.appendChild(nameCell);

      days.forEach((d, i) => {
        const cell = document.createElement("span");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "habit-tick" + (i === todayIdx ? " is-today" : "") + (i > todayIdx ? " is-future" : "");
        btn.setAttribute("aria-pressed", String(ticks[h][i]));
        btn.setAttribute("aria-label", (name || "Habit " + (h + 1)) + " on " + d.toLocaleDateString("en-US", { weekday: "long" }));
        btn.textContent = ticks[h][i] ? "✓" : "";
        btn.addEventListener("click", () => {
          ticks[h][i] = !ticks[h][i];
          btn.setAttribute("aria-pressed", String(ticks[h][i]));
          btn.textContent = ticks[h][i] ? "✓" : "";
          save(weekKey, ticks);
          updateHabits();
        });
        cell.appendChild(btn);
        row.appendChild(cell);
      });
      table.appendChild(row);
    });
  }

  function streak(h) {
    let n = 0;
    for (let i = todayIdx; i >= 0; i--) {
      if (ticks[h][i]) n++;
      else if (i === todayIdx) continue; // today isn't over yet
      else break;
    }
    return n;
  }

  function updateHabits() {
    const active = names.map((n, i) => ({ name: n.trim(), i })).filter((h) => h.name);
    const possible = active.length * (todayIdx + 1);
    const done = active.reduce((t, h) => t + ticks[h.i].slice(0, todayIdx + 1).filter(Boolean).length, 0);
    const pct = possible ? done / possible : 0;
    el("habit-meter").style.width = Math.max(possible && done ? 4 : 0, pct * 100) + "%";
    el("habit-caption").textContent = possible ? done + " of " + possible + " ticks so far this week (" + Math.round(pct * 100) + "%)" : "Name a habit to begin";

    let title, summary;
    if (!active.length) {
      title = "Add a habit to begin";
      summary = "Type a small habit you'd like to build, then tick each day you do it.";
    } else if (done === 0) {
      title = "A fresh start";
      summary = "Nothing ticked yet this week. Pick the easiest habit and do it once today.";
    } else if (pct >= 0.8) {
      title = "You're on a roll";
      summary = "You're keeping up with nearly everything this week. That consistency is what makes habits stick.";
    } else if (pct >= 0.5) {
      title = "Building momentum";
      summary = "You're doing more than half of your habits so far. Keep showing up, even in small ways.";
    } else {
      title = "Every tick counts";
      summary = "It's been a patchy week, and that's okay. Missing a day doesn't undo your progress, so just do the next one.";
    }
    el("habit-title").textContent = title;
    el("habit-summary").textContent = summary;

    const steps = [];
    active.forEach((h) => {
      const s = streak(h.i);
      const count = ticks[h.i].filter(Boolean).length;
      steps.push(h.name + ": " + count + (count === 1 ? " day" : " days") + " this week" + (s >= 2 ? ", " + s + "-day streak" : "") + ".");
    });
    const missedToday = active.filter((h) => !ticks[h.i][todayIdx]);
    if (missedToday.length && active.length) steps.push("Still to do today: " + missedToday.map((h) => h.name).join(", ") + ".");
    if (active.length) steps.push("Tip: pair a habit with something you already do, like a walk right after lunch.");
    renderSteps("habit-steps", steps);
  }

  el("habit-clear").addEventListener("click", () => {
    ticks = [0, 1, 2].map(() => [false, false, false, false, false, false, false]);
    save(weekKey, ticks);
    buildHabitTable();
    updateHabits();
  });

  buildHabitTable();
  updateHabits();
})();
