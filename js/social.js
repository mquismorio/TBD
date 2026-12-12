// Social page tools: "Should I bring it up?" and "Relationship energy map".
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

  /* ---------- Should I bring it up? ---------- */
  const ids = ["bother", "often", "close", "heat", "stakes", "raised"];
  const scale = {
    bother: ["Barely", "Barely", "A little", "A little", "Somewhat", "Somewhat", "Quite a bit", "Quite a bit", "A lot", "Constantly", "Constantly"],
    often: ["Just once", "Just once", "Rarely", "Rarely", "Now and then", "Now and then", "Often", "Often", "Regularly", "All the time", "All the time"],
    close: ["Acquaintance", "Acquaintance", "Casual", "Casual", "Friendly", "Friendly", "Close", "Close", "Very close", "Very close", "Very close"],
    heat: ["Calm", "Calm", "Settled", "Settled", "A bit tense", "A bit tense", "Frustrated", "Upset", "Upset", "Very upset", "Very upset"],
    stakes: ["Very little", "Very little", "A little", "A little", "Some", "Some", "Quite a bit", "Quite a bit", "A lot", "A lot", "A lot"],
    raised: ["Never", "Never", "Once", "Once", "A couple of times", "A couple of times", "Several times", "Several times", "Many times", "Many times", "Many times"],
  };

  const outcomes = {
    talk: {
      title: "Talk it through",
      summary: "This matters enough that holding it in will likely cost you more than raising it. You're in a good place to have a calm, honest conversation.",
      steps: ["Choose a private, unhurried moment to talk.", "Describe what happened and how it affected you, without blaming.", "Ask how they see it, and listen before responding."],
    },
    cool: {
      title: "Cool off first, then talk",
      summary: "It's worth addressing, but strong feelings right now could make the conversation harder. Give yourself time to settle so you can say what you mean.",
      steps: ["Step away for a few hours or sleep on it.", "Write down what you want them to understand.", "Plan when you'll talk so it doesn't get avoided."],
    },
    write: {
      title: "Write it down before deciding",
      summary: "It's on your mind, but it may not need a conversation yet. Getting your thoughts on paper will show you whether it's a one-off or something to raise.",
      steps: ["Jot down what happened and why it bothered you.", "Notice if it happens again over the next week or two.", "If it keeps coming up, plan a conversation."],
    },
    letgo: {
      title: "Let it go",
      summary: "This seems minor and unlikely to cause lasting harm. Letting it go can protect your energy and the relationship.",
      steps: ["Remind yourself it was small and not worth carrying.", "Give them the benefit of the doubt this time.", "If it starts to repeat, check in with this tool again."],
    },
    support: {
      title: "Get outside support",
      summary: "You've raised this before and it still matters a lot. A different approach or a neutral person may help where talking alone hasn't.",
      steps: ["Talk it over with someone you trust for a fresh perspective.", "Consider a mentor, advisor, counselor or mediator.", "Think about what boundary you need if things don't change."],
    },
  };

  function updateConflict() {
    const v = {};
    ids.forEach((id) => {
      const input = el(id);
      v[id] = Number(input.value);
      el(id + "-value").textContent = scale[id][v[id]];
      fillSlider(input);
    });

    // How much this needs addressing (0–10)
    const weight = v.bother * 0.35 + v.often * 0.25 + v.stakes * 0.25 + v.close * 0.15;

    let key;
    if (v.raised >= 7 && weight >= 5) key = "support";
    else if (v.heat >= 7 && weight >= 4) key = "cool";
    else if (weight >= 6) key = "talk";
    else if (weight >= 3.5) key = "write";
    else key = "letgo";

    const o = outcomes[key];
    el("conflict-title").textContent = o.title;
    el("conflict-summary").textContent = o.summary;
    el("conflict-meter").style.width = Math.max(4, weight * 10) + "%";
    const level = weight >= 6 ? "Needs addressing" : weight >= 3.5 ? "Worth watching" : "Minor";
    const mood = v.heat >= 7 ? "feelings running high" : v.heat >= 4 ? "some tension" : "feeling calm";
    el("conflict-caption").textContent = level + " · " + mood;

    const steps = o.steps.slice();
    if (v.close >= 7 && key !== "letgo") steps.push("This is someone close to you, so start by saying how much the relationship matters.");
    if (v.often >= 7 && (key === "talk" || key === "cool")) steps.push("It keeps happening, so talk about the pattern rather than one moment.");
    if (v.raised >= 3 && v.raised < 7 && (key === "talk" || key === "cool")) steps.push("You've raised it before, so try a different time, setting or way of explaining.");
    if (v.heat >= 7 && key !== "cool") steps.push("You're feeling heated. Take a breath before acting on any decision.");
    renderSteps("conflict-steps", steps);
  }

  ids.forEach((id) => el(id).addEventListener("input", updateConflict));
  updateConflict();

  /* ---------- Relationship energy map ---------- */
  const MAX_PEOPLE = 8;
  const list = el("people-list");
  const addBtn = el("add-person");
  let counter = 0;

  const closeWords = ["Distant", "Distant", "Not close", "Not close", "Somewhat", "Somewhat", "Close", "Close", "Very close", "Very close", "Very close"];
  const energyWords = ["Very draining", "Draining", "Draining", "A bit draining", "A bit draining", "Neutral", "A bit energizing", "A bit energizing", "Energizing", "Energizing", "Very energizing"];

  function personCard(name, close, energy) {
    counter += 1;
    const n = counter;
    const card = document.createElement("div");
    card.className = "slider-field person";
    card.innerHTML = `
      <div class="person-head">
        <label class="visually-hidden" for="p${n}-name">Person name or initials</label>
        <input type="text" class="text-input person-name" id="p${n}-name" maxlength="20" placeholder="Name or initials">
        <button type="button" class="remove-person" aria-label="Remove this person">&times;</button>
      </div>
      <div class="slider-head"><label for="p${n}-close">How close are you?</label><span class="slider-value"></span></div>
      <input type="range" id="p${n}-close" class="p-close" min="0" max="10" step="1">
      <div class="slider-ends"><span>Distant</span><span>Very close</span></div>
      <div class="slider-head spaced"><label for="p${n}-energy">How do you feel after time with them?</label><span class="slider-value"></span></div>
      <input type="range" id="p${n}-energy" class="p-energy" min="0" max="10" step="1">
      <div class="slider-ends"><span>Drained</span><span>Energized</span></div>`;
    card.querySelector(".person-name").value = name;
    card.querySelector(".p-close").value = close;
    card.querySelector(".p-energy").value = energy;
    card.addEventListener("input", updateMap);
    card.querySelector(".remove-person").addEventListener("click", () => {
      card.remove();
      updateMap();
    });
    list.appendChild(card);
  }

  function readPeople() {
    return Array.from(list.querySelectorAll(".person")).map((card, i) => {
      const closeIn = card.querySelector(".p-close");
      const energyIn = card.querySelector(".p-energy");
      const close = Number(closeIn.value);
      const energy = Number(energyIn.value);
      const values = card.querySelectorAll(".slider-value");
      values[0].textContent = closeWords[close];
      values[1].textContent = energyWords[energy];
      fillSlider(closeIn);
      fillSlider(energyIn);
      const name = card.querySelector(".person-name").value.trim() || "Person " + (i + 1);
      return { name, close, energy };
    });
  }

  function zone(p) {
    const close = p.close >= 5;
    if (p.energy > 5) return close ? "invest" : "grow";
    if (p.energy < 5) return close ? "boundary" : "less";
    return "neutral";
  }

  const zoneAdvice = {
    invest: "Invest here. Make regular time for them; they lift you up.",
    grow: "Grow this. You enjoy their company, so consider reaching out more.",
    boundary: "Set gentle boundaries. They matter to you but leave you drained.",
    less: "Give less time. It's okay to keep this one light.",
    neutral: "Steady. Neither draining nor energizing right now.",
  };

  const SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, text) {
    const e = document.createElementNS(SVGNS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function drawMap(people) {
    const svg = el("energy-map");
    svg.innerHTML = "";
    const pad = 40, size = 340, mid = pad + size / 2;
    const quads = [
      { x: pad, y: pad, fill: "rgba(128,144,118,0.18)", label: "Grow these", lx: pad + 10, ly: pad + 22, anchor: "start" },
      { x: mid, y: pad, fill: "rgba(248,215,148,0.45)", label: "Invest here", lx: pad + size - 10, ly: pad + 22, anchor: "end" },
      { x: pad, y: mid, fill: "rgba(144,132,113,0.16)", label: "Give less time", lx: pad + 10, ly: pad + size - 12, anchor: "start" },
      { x: mid, y: mid, fill: "rgba(76,61,25,0.16)", label: "Set boundaries", lx: pad + size - 10, ly: pad + size - 12, anchor: "end" },
    ];
    quads.forEach((q) => {
      svg.appendChild(svgEl("rect", { x: q.x, y: q.y, width: size / 2, height: size / 2, fill: q.fill }));
      svg.appendChild(svgEl("text", { x: q.lx, y: q.ly, "text-anchor": q.anchor, class: "map-quad" }, q.label));
    });
    svg.appendChild(svgEl("rect", { x: pad, y: pad, width: size, height: size, fill: "none", class: "map-frame" }));
    svg.appendChild(svgEl("line", { x1: mid, y1: pad, x2: mid, y2: pad + size, class: "map-axis" }));
    svg.appendChild(svgEl("line", { x1: pad, y1: mid, x2: pad + size, y2: mid, class: "map-axis" }));
    svg.appendChild(svgEl("text", { x: mid, y: pad + size + 26, "text-anchor": "middle", class: "map-label" }, "Distant  ←  Closeness  →  Close"));
    const yl = svgEl("text", { x: 16, y: mid, "text-anchor": "middle", class: "map-label", transform: `rotate(-90 16 ${mid})` }, "Drains me  ←  Energy  →  Energizes me");
    svg.appendChild(yl);

    // Nudge dots apart when several people share the same spot
    const seen = {};
    people.forEach((p) => {
      const key = p.close + "," + p.energy;
      const k = (seen[key] = (seen[key] || 0) + 1) - 1;
      const cx = pad + (p.close / 10) * size + (k % 2 ? 14 : -14) * Math.ceil(k / 2) * (k ? 1 : 0);
      const cy = pad + size - (p.energy / 10) * size;
      const initials = p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      const g = svgEl("g", { class: "map-dot" });
      g.appendChild(svgEl("title", {}, p.name));
      g.appendChild(svgEl("circle", { cx, cy, r: 16 }));
      g.appendChild(svgEl("text", { x: cx, y: cy + 5, "text-anchor": "middle" }, initials));
      svg.appendChild(g);
    });
  }

  function updateMap() {
    const people = readPeople();
    addBtn.disabled = people.length >= MAX_PEOPLE;
    drawMap(people);

    let title, summary;
    const steps = [];
    if (people.length === 0) {
      title = "Add someone to begin";
      summary = "Add at least one person to see where they land on your map.";
    } else {
      const avg = people.reduce((t, p) => t + p.energy, 0) / people.length;
      const drainingClose = people.filter((p) => zone(p) === "boundary");
      const lifting = people.filter((p) => zone(p) === "invest" || zone(p) === "grow");
      if (drainingClose.length) {
        title = drainingClose.length === 1 ? "A close tie is draining you" : "Some close ties are draining you";
        summary = "People you're close to can still take more than they give at times. Small boundaries can protect your energy without pushing them away.";
      } else if (avg >= 6) {
        title = "Your circle lifts you up";
        summary = "Most of the people you've mapped leave you feeling energized. Protect time with them, especially during busy or stressful weeks.";
      } else if (avg <= 4) {
        title = "Your energy is being stretched";
        summary = "Time with these people tends to leave you drained. It may help to rebalance where your social energy goes.";
      } else {
        title = "A balanced circle";
        summary = "Your relationships are a mix of energizing and neutral. Lean into the ones that lift you up.";
      }
      if (lifting.length && !drainingClose.length && avg < 6) summary += " " + lifting.length + " of them clearly energize you.";
      people.forEach((p) => steps.push(p.name + ": " + zoneAdvice[zone(p)]));
    }
    el("map-title").textContent = title;
    el("map-summary").textContent = summary;
    renderSteps("map-steps", steps);
  }

  addBtn.addEventListener("click", () => {
    if (list.querySelectorAll(".person").length >= MAX_PEOPLE) return;
    personCard("", 5, 5);
    updateMap();
    list.lastElementChild.querySelector(".person-name").focus();
  });

  // Starter examples so the map isn't empty
  personCard("", 8, 8);
  personCard("", 3, 7);
  personCard("", 7, 2);
  updateMap();
})();
