// Financial page tools: "Should I buy it?" and "Savings goal timeline".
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

  /* ---------- Should I buy it? ---------- */
  const buyIds = ["need", "use", "fit", "waited", "alt", "mood"];
  const buyScale = {
    need: ["Pure want", "Pure want", "Mostly want", "Mostly want", "Nice to have", "Nice to have", "Useful", "Useful", "Important", "Essential", "Essential"],
    use: ["Once", "Rarely", "Rarely", "A few times", "A few times", "Monthly", "Monthly", "Weekly", "Weekly", "Every day", "Every day"],
    fit: ["Can't afford", "Would stretch me", "Would stretch me", "Tight", "Tight", "Manageable", "Manageable", "Comfortable", "Comfortable", "Easily", "Easily"],
    waited: ["Just now", "Just now", "A day or two", "A day or two", "A week", "A week", "A few weeks", "A few weeks", "A month+", "For months", "For months"],
    alt: ["Good one exists", "Good one exists", "Decent option", "Decent option", "Some options", "Some options", "Not really", "Not really", "Hardly any", "None", "None"],
    mood: ["Calm", "Calm", "Clear-headed", "Clear-headed", "Fine", "Fine", "A bit rushed", "Stressed", "Stressed", "Very rushed", "Very rushed"],
  };

  const buyOutcomes = {
    go: {
      title: "Go for it",
      summary: "You need it, you'll use it, it fits your budget and you've given it real thought. This looks like a purchase you won't regret.",
      steps: ["Compare a couple of sellers for the best price.", "Check the return policy before you buy.", "Enjoy it, guilt-free."],
    },
    wait: {
      title: "Wait 48 hours",
      summary: "This might be the moment talking more than the need. A short pause helps you tell a real want from an impulse.",
      steps: ["Save it to a wishlist or leave it in the cart.", "Revisit in two days. If you still want it just as much, that's a good sign.", "Notice what you were feeling when the urge hit."],
    },
    cheaper: {
      title: "Look for a cheaper option",
      summary: "It's worth having, but there's a good alternative out there. You could get most of the value for less.",
      steps: ["Look for second-hand, refurbished or older models.", "See if you can borrow, rent or share it.", "Set a price you're happy to pay and wait for it."],
    },
    stretch: {
      title: "Find a way that fits",
      summary: "You genuinely need this, but right now it would stretch your budget. Focus on getting it without straining your finances.",
      steps: ["Look for the most affordable version that still does the job.", "Set aside a little each week until you can buy it outright.", "Check whether a cost you can pause or cut could make room."],
    },
    skip: {
      title: "Skip it for now",
      summary: "The value doesn't quite add up at the moment. Letting this one go keeps your money for things that matter more to you.",
      steps: ["Remove it from your cart or wishlist.", "Put the amount toward a savings goal instead.", "If it keeps coming back to mind in a month, reassess then."],
    },
  };

  function updateBuy() {
    const v = {};
    buyIds.forEach((id) => {
      const input = el(id);
      v[id] = Number(input.value);
      el(id + "-value").textContent = buyScale[id][v[id]];
      fillSlider(input);
    });

    // How much value the purchase would bring (0–10)
    const value = v.need * 0.35 + v.use * 0.25 + v.waited * 0.2 + v.alt * 0.2;

    let key;
    if (v.fit <= 2) key = v.need >= 8 ? "stretch" : "skip";
    else if (v.mood >= 7 || (v.waited <= 2 && v.need < 7)) key = "wait";
    else if (value >= 6.5 && v.fit >= 5) key = "go";
    else if (v.alt <= 3) key = "cheaper";
    else if (value < 4) key = "skip";
    else key = "wait";

    const o = buyOutcomes[key];
    el("buy-title").textContent = o.title;
    el("buy-summary").textContent = o.summary;
    el("buy-meter").style.width = Math.max(4, value * 10) + "%";

    const valueWord = value >= 6.5 ? "Strong value" : value >= 4 ? "Moderate value" : "Low value";
    const budgetWord = v.fit >= 7 ? "fits your budget well" : v.fit >= 5 ? "fits your budget" : v.fit >= 3 ? "tight on budget" : "would strain your budget";
    el("buy-caption").textContent = valueWord + " · " + budgetWord;

    const steps = o.steps.slice();
    if (v.use >= 7 && key !== "skip") steps.push("You'd use it often, so a slightly better-quality version may cost less per use over time.");
    if (v.mood >= 7 && key !== "wait") steps.push("You're feeling rushed. Double-check the decision once you're calmer.");
    renderSteps("buy-steps", steps);
  }

  buyIds.forEach((id) => el(id).addEventListener("input", updateBuy));
  updateBuy();

  /* ---------- Savings goal timeline ---------- */
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const dateFmt = { month: "short", day: "numeric", year: "numeric" };
  const addWeeks = (weeks) => {
    const d = new Date();
    d.setDate(d.getDate() + Math.ceil(weeks * 7));
    return d.toLocaleDateString("en-US", dateFmt);
  };
  const weeksText = (w) => {
    if (w <= 1) return "about a week";
    if (w < 9) return "about " + Math.ceil(w) + " weeks";
    const months = Math.round(w / 4.345);
    if (months < 24) return "about " + months + " months";
    return "about " + (w / 52.18).toFixed(1).replace(/\.0$/, "") + " years";
  };

  function updateSave() {
    const name = el("goal-name").value.trim();
    const goal = Math.max(0, Number(el("goal-amount").value) || 0);
    const saved = Math.max(0, Number(el("goal-saved").value) || 0);
    const weeklyInput = el("goal-weekly");
    const weekly = Number(weeklyInput.value);
    el("goal-weekly-value").textContent = money(weekly) + " / week";
    fillSlider(weeklyInput);

    const label = name ? "your goal (" + name + ")" : "your goal";
    const remaining = Math.max(0, goal - saved);
    const pct = goal > 0 ? Math.min(100, (saved / goal) * 100) : 0;
    el("save-meter").style.width = Math.max(pct > 0 ? 3 : 0, pct) + "%";
    el("save-caption").textContent = goal > 0
      ? money(saved) + " of " + money(goal) + " saved (" + Math.round(pct) + "%)"
      : "Enter a goal amount to get started";

    const milestones = el("save-milestones");
    milestones.innerHTML = "";
    const steps = [];
    let title, summary;

    if (goal <= 0) {
      title = "Set a goal";
      summary = "Add the amount you'd like to save and your reading will appear here.";
    } else if (remaining === 0) {
      title = "Goal reached!";
      summary = "You've already saved enough for " + label + ". Nice work.";
      steps.push("Decide whether to spend it as planned or keep building.", "Pick your next goal while the habit is fresh.");
    } else if (weekly === 0) {
      title = "Choose a weekly amount";
      summary = "You have " + money(remaining) + " to go. Move the weekly slider to see when you could reach " + label + ".";
      steps.push("Even $5–10 a week adds up and builds the habit.");
    } else {
      const weeks = remaining / weekly;
      title = weeksText(weeks).replace(/^about/, "About") + " to go";
      const finish = addWeeks(weeks);
      if (weeks <= 12) summary = "At " + money(weekly) + " a week you'll reach " + label + " around " + finish + ". That's well within reach.";
      else if (weeks <= 52) summary = "At " + money(weekly) + " a week you'll reach " + label + " around " + finish + ". Steady saving will get you there.";
      else summary = "At " + money(weekly) + " a week you'll reach " + label + " around " + finish + ". It's a long road, so small changes can make a big difference.";

      // Milestones at 25%, 50%, 75% and 100% of the goal
      [0.25, 0.5, 0.75, 1].forEach((m) => {
        const target = goal * m;
        const li = document.createElement("li");
        const done = saved >= target;
        li.className = done ? "done" : "";
        const when = done ? "Reached" : addWeeks((target - saved) / weekly);
        li.innerHTML = "<strong></strong><span></span>";
        li.querySelector("strong").textContent = Math.round(m * 100) + "% · " + money(target);
        li.querySelector("span").textContent = when;
        milestones.appendChild(li);
      });

      const boost = weekly < 300 ? Math.min(300, weekly + 10) : null;
      if (boost) {
        const sooner = weeks - remaining / boost;
        if (sooner >= 1) steps.push("Saving " + money(boost - weekly) + " more a week gets you there " + weeksText(sooner) + " sooner (" + addWeeks(remaining / boost) + ").");
      }
      steps.push("Set up an automatic weekly transfer so you don't have to decide each time.");
      if (weeks > 52) steps.push("Consider a smaller first milestone to celebrate along the way.");
    }

    el("save-title").textContent = title;
    el("save-summary").textContent = summary;
    renderSteps("save-steps", steps);
  }

  ["goal-name", "goal-amount", "goal-saved", "goal-weekly"].forEach((id) => el(id).addEventListener("input", updateSave));
  updateSave();
})();
