// Logistical decision check: reads the sliders and gives a reading of the situation.
(function () {
  const ids = ["urgency", "impact", "effort", "flex", "people", "energy"];
  const el = (id) => document.getElementById(id);

  // Words shown next to each slider for its current value
  const scale = {
    urgency: ["Whenever", "Whenever", "Someday", "Someday", "In a few weeks", "In a few weeks", "This week", "This week", "In a day or two", "Today", "Today"],
    impact: ["Barely matters", "Minor hassle", "Minor hassle", "Small setback", "Small setback", "Noticeable", "Noticeable", "Costly", "Costly", "Serious", "Serious"],
    effort: ["Minutes", "Minutes", "Under an hour", "Under an hour", "A few hours", "A few hours", "Half a day", "A full day", "A full day", "Several days", "Several days"],
    flex: ["Fixed", "Fixed", "Hard to move", "Hard to move", "Somewhat", "Somewhat", "Fairly flexible", "Fairly flexible", "Flexible", "Very flexible", "Very flexible"],
    people: ["Just me", "Just me", "One person", "One person", "A couple", "A few people", "A few people", "Several", "Several", "Many", "Many"],
    energy: ["Drained", "Drained", "Low", "Low", "Okay", "Okay", "Steady", "Good", "Good", "Energized", "Energized"],
  };

  const outcomes = {
    now: {
      title: "Do it now",
      summary: "This is pressing, it matters, and it won't take long. Getting it off your plate will free up headspace for everything else.",
      steps: ["Handle it today, ideally in the next free block.", "Set a 15–30 minute timer and finish it in one go.", "Tell anyone waiting on it once it's done."],
    },
    schedule: {
      title: "Schedule it first",
      summary: "This one matters and is coming up soon, but it takes real time. Protect time for it on your calendar before other things fill the space.",
      steps: ["Block a specific time on your calendar in the next day or two.", "Break it into two or three smaller steps.", "Clear or move lower-priority plans around it."],
    },
    plan: {
      title: "Put it on the calendar",
      summary: "It's worth doing, but it doesn't need to be decided right this second. Giving it a set time stops it from looping in your head.",
      steps: ["Pick a day this week and add it to your calendar.", "Set a reminder the day before.", "Note anything you need to bring or prepare."],
    },
    batch: {
      title: "Batch it",
      summary: "Small and low-stakes. Grouping it with similar errands saves trips, time and decisions.",
      steps: ["Add it to a running errands or to-do list.", "Do it alongside other small tasks in one session.", "Don't spend more thinking time on it than doing time."],
    },
    defer: {
      title: "Delegate, defer or drop",
      summary: "It takes a lot of effort for a fairly small payoff. Ask whether it needs to be you, needs to be now, or needs to happen at all.",
      steps: ["See if someone else can take it on, or share it.", "If it can wait, set a check-in date to revisit it.", "If nothing bad happens without it, give yourself permission to let it go."],
    },
  };

  function read() {
    const v = {};
    ids.forEach((id) => (v[id] = Number(el(id).value)));
    return v;
  }

  function update() {
    const v = read();

    ids.forEach((id) => {
      el(id + "-value").textContent = scale[id][v[id]];
      el(id).style.setProperty("--fill", v[id] * 10 + "%");
    });

    // Flexibility softens urgency: a movable task is less pressing than its deadline suggests.
    const effectiveUrgency = v.urgency * (1 - v.flex * 0.04);
    const priority = effectiveUrgency * 0.4 + v.impact * 0.4 + v.people * 0.2; // 0–10
    const heavy = v.effort >= 5;

    let key;
    if (priority >= 6) key = heavy ? "schedule" : "now";
    else if (priority >= 3.5) key = "plan";
    else key = heavy ? "defer" : "batch";

    const o = outcomes[key];
    el("result-title").textContent = o.title;
    el("result-summary").textContent = o.summary;

    const level = priority >= 6 ? "High priority" : priority >= 3.5 ? "Medium priority" : "Low priority";
    el("result-meter-fill").style.width = Math.max(4, priority * 10) + "%";
    el("result-meter-caption").textContent = level + " · " + (heavy ? "bigger time commitment" : "quick to do");

    const steps = o.steps.slice();
    if (v.energy <= 3 && (key === "now" || key === "schedule")) {
      steps.push("Your energy is low. If it can wait a few hours, rest first; if not, just do the smallest next step.");
    }
    if (v.flex >= 7 && key !== "now") {
      steps.push("Since it's flexible, choose the time slot that's easiest on the rest of your week.");
    }
    if (v.people >= 6) {
      steps.push("Others are relying on this, so let them know your plan and timing.");
    }

    const list = el("result-steps");
    list.innerHTML = "";
    steps.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      list.appendChild(li);
    });

    el("result").dataset.outcome = key;
  }

  ids.forEach((id) => el(id).addEventListener("input", update));
  update();
})();
