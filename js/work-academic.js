// Work/ Academic page: weekly deadline planner.
// Builds a 7-day plan from today, filling each day's available hours with the
// soonest deadlines first, and flags anything that can't be finished in time.
(function () {
  const el = (id) => document.getElementById(id);
  const rows = el("task-rows");
  const addBtn = el("add-task");
  const MAX_TASKS = 10;
  const COLORS = ["#809076", "#F8D794", "#908471", "#4C3D19", "#284139", "#36422E", "#c9b27a", "#a3b096", "#6b5a3a", "#5b6e52"];
  let counter = 0;

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(new Date());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const toInput = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const fromInput = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  const dayDiff = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
  const fmtShort = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const hrs = (h) => {
    const r = Math.round(h * 2) / 2;
    return r + (r === 1 ? " hr" : " hrs");
  };

  function fillSlider(input) {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }

  function taskRow(name, dueOffset, hours) {
    counter += 1;
    const n = counter;
    const row = document.createElement("div");
    row.className = "task-row";
    row.setAttribute("role", "row");
    row.innerHTML = `
      <span role="cell"><label class="visually-hidden" for="t${n}-name">Task or assignment</label>
        <input type="text" class="text-input t-name" id="t${n}-name" maxlength="40" placeholder="e.g. History essay"></span>
      <span role="cell"><label class="visually-hidden" for="t${n}-due">Due date</label>
        <input type="date" class="text-input t-due" id="t${n}-due"></span>
      <span role="cell"><label class="visually-hidden" for="t${n}-hours">Hours needed</label>
        <input type="number" class="text-input t-hours" id="t${n}-hours" min="0.5" max="60" step="0.5" inputmode="decimal"></span>
      <span role="cell"><button type="button" class="remove-person" aria-label="Remove this deadline">&times;</button></span>`;
    row.querySelector(".t-name").value = name;
    row.querySelector(".t-due").value = toInput(addDays(today, dueOffset));
    row.querySelector(".t-due").min = toInput(today);
    row.querySelector(".t-hours").value = hours;
    row.addEventListener("input", update);
    row.addEventListener("change", update);
    row.querySelector(".remove-person").addEventListener("click", () => {
      row.remove();
      update();
    });
    rows.appendChild(row);
  }

  function readTasks() {
    return Array.from(rows.querySelectorAll(".task-row"))
      .map((row, i) => {
        const due = fromInput(row.querySelector(".t-due").value);
        const hours = Math.max(0, Number(row.querySelector(".t-hours").value) || 0);
        const name = row.querySelector(".t-name").value.trim() || "Task " + (i + 1);
        row.style.setProperty("--task-color", COLORS[i % COLORS.length]);
        return { name, due, hours, color: COLORS[i % COLORS.length], remaining: hours, order: i };
      })
      .filter((t) => t.due && t.hours > 0);
  }

  function capacityFor(date) {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    return Number(weekend ? el("weekend-hours").value : el("daily-hours").value);
  }

  function plan(tasks) {
    // Look far enough ahead to place every task, but show only the first 7 days.
    const lastDue = tasks.reduce((m, t) => Math.max(m, dayDiff(today, t.due)), 6);
    const horizon = Math.max(7, lastDue + 1);
    const days = [];
    for (let i = 0; i < horizon; i++) {
      const date = addDays(today, i);
      days.push({ date, cap: capacityFor(date), used: 0, blocks: [], due: [] });
    }
    tasks.forEach((t) => {
      const idx = dayDiff(today, t.due);
      if (idx >= 0 && idx < days.length) days[idx].due.push(t);
    });

    const queue = tasks.slice().sort((a, b) => a.due - b.due || a.order - b.order);
    days.forEach((day, idx) => {
      // Up to 3 hours on one task per pass so longer tasks spread across days
      let guard = 0;
      while (day.cap - day.used >= 0.5 && guard++ < 50) {
        const open = queue.filter((t) => t.remaining > 0 && dayDiff(today, t.due) >= idx);
        const late = queue.filter((t) => t.remaining > 0 && dayDiff(today, t.due) < idx);
        const pick = open[0] || late[0];
        if (!pick) break;
        const amount = Math.min(pick.remaining, day.cap - day.used, 3);
        const rounded = Math.max(0.5, Math.floor(amount * 2) / 2);
        if (rounded > day.cap - day.used) break;
        pick.remaining -= rounded;
        day.used += rounded;
        const existing = day.blocks.find((b) => b.task === pick);
        if (existing) existing.hours += rounded;
        else day.blocks.push({ task: pick, hours: rounded, late: dayDiff(today, pick.due) < idx });
        if (dayDiff(today, pick.due) === idx && pick.remaining <= 0) pick.doneOnDueDay = true;
      }
    });

    // Work out which tasks miss their deadline
    tasks.forEach((t) => {
      const dueIdx = dayDiff(today, t.due);
      let doneBy = 0;
      days.forEach((d, i) => {
        if (i <= dueIdx) d.blocks.forEach((b) => { if (b.task === t) doneBy += b.hours; });
      });
      t.shortfall = Math.max(0, t.hours - doneBy);
      t.pastDue = dueIdx < 0;
    });
    return days;
  }

  /* ---------- Calendar views: today, one week, one month ---------- */
  const view = { mode: "week", weekStart: today, monthStart: new Date(today.getFullYear(), today.getMonth(), 1) };
  let lastDays = [];
  let lastTasks = [];

  // Plan details for any date: past dates, planned dates, or empty future dates
  function dayInfo(date) {
    const idx = dayDiff(today, date);
    if (idx < 0) return { date, past: true, cap: 0, used: 0, blocks: [], due: lastTasks.filter((t) => dayDiff(t.due, date) === 0) };
    if (idx < lastDays.length) return lastDays[idx];
    return { date, cap: capacityFor(date), used: 0, blocks: [], due: [] };
  }

  function blockEl(b, compact) {
    const block = document.createElement("div");
    block.className = "week-block" + (b.late ? " late" : "") + (compact ? " compact" : "");
    block.style.setProperty("--task-color", b.task.color);
    block.style.setProperty("--h", Math.max(1, b.hours));
    block.title = b.task.name + ": " + hrs(b.hours) + (b.late ? " (after deadline)" : "");
    block.innerHTML = "<span></span><em></em>";
    block.querySelector("span").textContent = b.task.name;
    block.querySelector("em").textContent = hrs(b.hours) + (b.late ? " · late" : "");
    return block;
  }

  function dueEl(t, compact) {
    const flag = document.createElement("div");
    flag.className = "week-due" + (t.shortfall > 0 ? " at-risk" : "") + (compact ? " compact" : "");
    flag.textContent = (compact ? "Due: " : "Due: ") + t.name;
    flag.title = "Due: " + t.name;
    return flag;
  }

  function dayColumn(day, label) {
    const col = document.createElement("div");
    const isToday = dayDiff(today, day.date) === 0;
    col.className = "week-day" + (isToday ? " is-today" : "") + (day.past ? " is-past" : "");
    const head = document.createElement("div");
    head.className = "week-day-head";
    head.innerHTML = "<strong></strong><span></span>";
    head.querySelector("strong").textContent = label || (isToday ? "Today" : day.date.toLocaleDateString("en-US", { weekday: "short" }));
    head.querySelector("span").textContent = day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    col.appendChild(head);

    const load = document.createElement("div");
    load.className = "week-load";
    load.textContent = day.past ? "Past" : day.cap === 0 ? "Day off" : hrs(day.used) + " of " + hrs(day.cap);
    col.appendChild(load);

    day.due.forEach((t) => col.appendChild(dueEl(t)));
    day.blocks.forEach((b) => col.appendChild(blockEl(b)));
    if (!day.blocks.length && !day.due.length) {
      const free = document.createElement("div");
      free.className = "week-free";
      free.textContent = day.past ? "" : day.cap === 0 ? "Rest" : "Free";
      col.appendChild(free);
    }
    return col;
  }

  function renderToday(container) {
    const wrap = document.createElement("div");
    wrap.className = "today-view";
    const day = dayInfo(today);
    const col = dayColumn(day, "Today");
    col.classList.add("today-main");
    wrap.appendChild(col);

    const side = document.createElement("div");
    side.className = "today-upcoming";
    side.innerHTML = "<h4>Coming up</h4>";
    const upcoming = lastTasks
      .filter((t) => dayDiff(today, t.due) >= 0)
      .sort((a, b) => a.due - b.due)
      .slice(0, 5);
    if (!upcoming.length) {
      const p = document.createElement("p");
      p.className = "week-free";
      p.textContent = "No upcoming deadlines.";
      side.appendChild(p);
    }
    upcoming.forEach((t) => {
      const item = document.createElement("div");
      item.className = "upcoming-item" + (t.shortfall > 0 ? " at-risk" : "");
      item.style.setProperty("--task-color", t.color);
      const d = dayDiff(today, t.due);
      item.innerHTML = "<strong></strong><span></span>";
      item.querySelector("strong").textContent = t.name;
      item.querySelector("span").textContent =
        (d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : "Due in " + d + " days (" + fmtShort(t.due) + ")") +
        (t.shortfall > 0 ? " · at risk" : "");
      side.appendChild(item);
    });
    wrap.appendChild(side);
    container.appendChild(wrap);
  }

  function renderWeekView(container) {
    const grid = document.createElement("div");
    grid.className = "week-grid";
    for (let i = 0; i < 7; i++) grid.appendChild(dayColumn(dayInfo(addDays(view.weekStart, i))));
    container.appendChild(grid);
  }

  function renderMonth(container) {
    const grid = document.createElement("div");
    grid.className = "month-grid";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((d) => {
      const h = document.createElement("div");
      h.className = "month-dow";
      h.textContent = d;
      grid.appendChild(h);
    });
    const first = view.monthStart;
    const start = addDays(first, -first.getDay());
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const cells = Math.ceil((first.getDay() + last.getDate()) / 7) * 7;
    for (let i = 0; i < cells; i++) {
      const date = addDays(start, i);
      const day = dayInfo(date);
      const cell = document.createElement("div");
      const inMonth = date.getMonth() === first.getMonth();
      cell.className = "month-cell" + (inMonth ? "" : " outside") + (dayDiff(today, date) === 0 ? " is-today" : "") + (day.past ? " is-past" : "");
      const num = document.createElement("div");
      num.className = "month-num";
      num.textContent = date.getDate();
      if (day.used > 0) {
        const tot = document.createElement("span");
        tot.textContent = hrs(day.used);
        num.appendChild(tot);
      }
      cell.appendChild(num);
      day.due.forEach((t) => cell.appendChild(dueEl(t, true)));
      day.blocks.forEach((b) => cell.appendChild(blockEl(b, true)));
      grid.appendChild(cell);
    }
    container.appendChild(grid);
  }

  function renderCalendar() {
    const container = el("calendar-view");
    container.innerHTML = "";
    document.querySelectorAll(".cal-views button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view.mode)));
    el("cal-nav").hidden = view.mode === "today";
    if (view.mode === "week") {
      const end = addDays(view.weekStart, 6);
      el("cal-label").textContent = view.weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " – " + end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      el("cal-reset").hidden = dayDiff(today, view.weekStart) === 0;
      renderWeekView(container);
    } else if (view.mode === "month") {
      el("cal-label").textContent = view.monthStart.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      el("cal-reset").hidden = view.monthStart.getMonth() === today.getMonth() && view.monthStart.getFullYear() === today.getFullYear();
      renderMonth(container);
    } else {
      renderToday(container);
    }
  }

  document.querySelectorAll(".cal-views button").forEach((b) =>
    b.addEventListener("click", () => {
      view.mode = b.dataset.view;
      renderCalendar();
    })
  );
  el("cal-prev").addEventListener("click", () => {
    if (view.mode === "week") view.weekStart = addDays(view.weekStart, -7);
    else view.monthStart = new Date(view.monthStart.getFullYear(), view.monthStart.getMonth() - 1, 1);
    renderCalendar();
  });
  el("cal-next").addEventListener("click", () => {
    if (view.mode === "week") view.weekStart = addDays(view.weekStart, 7);
    else view.monthStart = new Date(view.monthStart.getFullYear(), view.monthStart.getMonth() + 1, 1);
    renderCalendar();
  });
  el("cal-reset").addEventListener("click", () => {
    view.weekStart = today;
    view.monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    renderCalendar();
  });

  function update() {
    ["daily-hours", "weekend-hours"].forEach((id) => {
      const input = el(id);
      const v = Number(input.value);
      el(id + "-value").textContent = v === 0 ? "Day off" : hrs(v) + " / day";
      fillSlider(input);
    });

    const tasks = readTasks();
    addBtn.disabled = rows.querySelectorAll(".task-row").length >= MAX_TASKS;
    const days = plan(tasks);
    lastDays = days;
    lastTasks = tasks;
    window.__tbdPlan = () => ({ days: lastDays, tasks: lastTasks });
    renderCalendar();

    const week = days.slice(0, 7);
    const weekCap = week.reduce((t, d) => t + d.cap, 0);
    const weekUsed = week.reduce((t, d) => t + d.used, 0);
    const dueThisWeek = tasks.filter((t) => dayDiff(today, t.due) <= 6);
    const neededThisWeek = dueThisWeek.reduce((t, x) => t + x.hours, 0);
    const atRisk = tasks.filter((t) => t.shortfall > 0);
    const load = weekCap > 0 ? weekUsed / weekCap : 0;

    let title, summary;
    const steps = [];
    if (!tasks.length) {
      title = "Add a deadline to begin";
      summary = "Enter at least one task with a due date and estimated hours to build your week.";
      el("planner-meter").style.width = "0%";
      el("planner-caption").textContent = "Nothing planned yet";
    } else {
      if (atRisk.length) {
        title = atRisk.length === 1 ? "One deadline is at risk" : atRisk.length + " deadlines are at risk";
        summary = "With the time you've set aside, not everything fits before it's due. Adjust your hours, trim the work, or ask about more time early.";
      } else if (load >= 0.85) {
        title = "A full but doable week";
        summary = "Everything fits before its deadline, but there's little room for surprises. Protect your planned work blocks.";
      } else {
        title = "Your week is manageable";
        summary = "Everything fits before its deadline with some breathing room. Stick to the plan and you'll stay ahead.";
      }
      el("planner-meter").style.width = Math.min(100, Math.max(4, load * 100)) + "%";
      el("planner-caption").textContent = hrs(weekUsed) + " planned of " + hrs(weekCap) + " available this week · " + hrs(neededThisWeek) + " due within 7 days";

      atRisk.forEach((t) => {
        const daysLeft = dayDiff(today, t.due) + 1;
        const extra = daysLeft > 0 ? Math.ceil((t.shortfall / daysLeft) * 2) / 2 : t.shortfall;
        steps.push(t.name + " (due " + fmtShort(t.due) + ") is short by " + hrs(t.shortfall) + ". About " + hrs(extra) + " more per day would cover it, or ask for an extension now.");
      });
      const first = days[0].blocks[0];
      if (first) steps.push("Start today with " + first.task.name + " for " + hrs(first.hours) + ".");
      const busiest = week.reduce((a, b) => (b.used > a.used ? b : a), week[0]);
      if (busiest.used > 0) steps.push("Your busiest day is " + (busiest === week[0] ? "today" : fmtShort(busiest.date)) + " with " + hrs(busiest.used) + " planned.");
      const free = week.filter((d) => d.cap > 0 && d.used === 0);
      if (free.length && !atRisk.length) steps.push("You have free time on " + free.map((d) => fmtShort(d.date)).join(", ") + ". Use it as a buffer or to rest.");
      steps.push("Estimates are rarely perfect, so add a little extra time to anything new to you.");
    }

    el("planner-title").textContent = title;
    el("planner-summary").textContent = summary;
    const list = el("planner-steps");
    list.innerHTML = "";
    steps.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      list.appendChild(li);
    });
  }

  ["daily-hours", "weekend-hours"].forEach((id) => el(id).addEventListener("input", update));
  addBtn.addEventListener("click", () => {
    if (rows.querySelectorAll(".task-row").length >= MAX_TASKS) return;
    taskRow("", 7, 2);
    update();
    rows.lastElementChild.querySelector(".t-name").focus();
  });

  // Starter examples, dated relative to today
  taskRow("Essay draft", 3, 4);
  taskRow("Lab report", 5, 3);
  taskRow("Presentation slides", 6, 5);
  taskRow("Exam revision", 9, 6);
  update();
})();

// ---------- Export the plan as a calendar file (.ics) ----------
// Re-reads the page so the export always matches what's on screen.
(function () {
  const el = (id) => document.getElementById(id);
  const btn = el("export-ics");
  if (!btn) return;

  const pad = (n) => String(n).padStart(2, "0");
  const dateStr = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const localStamp = (d) => dateStr(d) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
  const utcStamp = (d) =>
    d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z";
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

  // Lines longer than 75 bytes must be folded
  function fold(line) {
    const out = [];
    let cur = "";
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) {
        out.push(cur);
        cur = ch;
      } else cur += ch;
    }
    out.push(cur);
    return out.join("\r\n ");
  }

  btn.addEventListener("click", () => {
    const plan = window.__tbdPlan && window.__tbdPlan();
    const note = el("export-note");
    if (!plan || !plan.tasks.length) {
      note.textContent = "Add at least one deadline first.";
      return;
    }
    const wantDeadlines = el("export-deadlines").checked;
    const wantSessions = el("export-sessions").checked;
    if (!wantDeadlines && !wantSessions) {
      note.textContent = "Choose deadlines, work sessions, or both.";
      return;
    }
    const [sh, sm] = (el("export-start").value || "16:00").split(":").map(Number);
    const now = new Date();
    const stamp = utcStamp(now);
    const uid = (k) => k + "-" + now.getTime() + "@tbd-planner";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TBD//Deadline Planner//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:TBD deadline plan"];
    let count = 0;

    if (wantDeadlines) {
      plan.tasks.forEach((t, i) => {
        const end = new Date(t.due.getFullYear(), t.due.getMonth(), t.due.getDate() + 1);
        lines.push(
          "BEGIN:VEVENT",
          "UID:" + uid("due-" + i),
          "DTSTAMP:" + stamp,
          "DTSTART;VALUE=DATE:" + dateStr(t.due),
          "DTEND;VALUE=DATE:" + dateStr(end),
          "SUMMARY:" + esc("Due: " + t.name),
          "DESCRIPTION:" + esc("Estimated " + t.hours + " hours of work. Planned with TBD."),
          "TRANSP:TRANSPARENT",
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          "DESCRIPTION:" + esc(t.name + " is due tomorrow"),
          "TRIGGER:-PT15H",
          "END:VALARM",
          "END:VEVENT"
        );
        count++;
      });
    }

    if (wantSessions) {
      plan.days.forEach((day, di) => {
        let start = new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate(), sh, sm);
        day.blocks.forEach((b, bi) => {
          const end = new Date(start.getTime() + b.hours * 3600000);
          lines.push(
            "BEGIN:VEVENT",
            "UID:" + uid("work-" + di + "-" + bi),
            "DTSTAMP:" + stamp,
            "DTSTART:" + localStamp(start),
            "DTEND:" + localStamp(end),
            "SUMMARY:" + esc("Work on: " + b.task.name),
            "DESCRIPTION:" + esc(b.hours + " hours toward " + b.task.name + " (due " + b.task.due.toDateString() + "). Planned with TBD."),
            "END:VEVENT"
          );
          start = end;
          count++;
        });
      });
    }

    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tbd-deadline-plan.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    note.textContent = "Downloaded " + count + (count === 1 ? " event" : " events") + ". Open the file to add them to your calendar.";
  });
})();
