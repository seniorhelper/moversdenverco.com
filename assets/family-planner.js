/* Settlewell family move task planner: who does which job in a parent's move, and by when.
   Runs in the browser only. The plan is kept in this browser's localStorage; nothing is sent anywhere.
   The quote handoff copies only the moving day and a count of jobs, never names or task text. */
(function () {
  "use strict";
  var root = document.getElementById("family-planner");
  if (!root) { return; }
  var KEY = "settlewell-family-plan", MAXP = 12, MAXT = 80;
  var STAGES = [["decide", "Decide"], ["sort", "Sort"], ["paper", "Paperwork"], ["book", "Book"], ["day", "Moving day"], ["settle", "Settle in"]];
  // [id, stage, days from moving day (negative = before), text, 1 = may need legal authority]
  var START = [
    ["d1", "decide", -84, "Ask the person moving what matters most, and write it down"],
    ["d2", "decide", -84, "Hold a family call and choose one point person for scheduling"],
    ["d3", "decide", -77, "Get the new home's floor plan and its move-in rules"],
    ["d4", "decide", -77, "Agree on a budget and who pays for what"],
    ["s1", "sort", -70, "Send photos of rooms and large pieces to relatives who live away"],
    ["s2", "sort", -63, "Sit in on the sorting sessions, one small area at a time"],
    ["s3", "sort", -56, "Collect each relative's keepsake requests"],
    ["s4", "sort", -42, "Arrange donation pickups, consignment or an estate sale"],
    ["p1", "paper", -56, "Find the will, powers of attorney and insurance papers, and note where the originals are"],
    ["p2", "paper", -42, "Read and sign the residency agreement or lease", 1],
    ["p3", "paper", -21, "Start utilities, phone and internet at the new home, and set end dates at the old one", 1],
    ["p4", "paper", -14, "Change the address for mail, Social Security and Medicare, banks and the DMV", 1],
    ["p5", "paper", -14, "Tell the doctors and pharmacy, and plan refills around the move"],
    ["b1", "book", -70, "Request two or three written estimates"],
    ["b2", "book", -49, "Check the mover's permit and read the contract before anyone signs"],
    ["b3", "book", -28, "Book the elevator, and ask the building if it needs a certificate of insurance"],
    ["b4", "book", -7, "Confirm the day, arrival time and both addresses with the mover"],
    ["m1", "day", 0, "Keep the person moving company all day, with meals and rest"],
    ["m2", "day", 0, "Meet the crew at the old home and check the paperwork"],
    ["m3", "day", 0, "Be at the new home to place furniture and make the bed"],
    ["m4", "day", 0, "Carry the medicines, documents and valuables by hand"],
    ["t1", "settle", 1, "Check the new home for rugs, cords and dark corners"],
    ["t2", "settle", 7, "Visit or call every day for the first week"],
    ["t3", "settle", 14, "Give the family member who lives nearest a day off"],
    ["t4", "settle", 28, "Clear what is left in the old home"],
    ["t5", "settle", 35, "Do the final walk-through and hand back the keys"]
  ];
  var OFFS = [-84, -77, -70, -63, -56, -49, -42, -35, -28, -21, -14, -7, -3, -1, 0, 1, 3, 7, 14, 21, 28, 35, 42, 56, 84];
  var ME = "Person moving";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) { e.className = c; } if (x != null) { e.textContent = x; } return e; }
  function clean(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n); }
  function empty(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }
  function two(n) { return ("0" + n).slice(-2); }
  function parse(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); if (!m) { return null; }
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] && +m[1] >= 2000 && +m[1] <= 2100 ? d : null;
  }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function fmt(d) { return DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }
  function ymd(d) { return "" + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function offText(n) {
    if (n === 0) { return "Moving day"; }
    var a = Math.abs(n), u = a % 7 === 0 ? a / 7 + (a === 7 ? " week" : " weeks") : a + (a === 1 ? " day" : " days");
    return u + (n < 0 ? " before" : " after");
  }

  function fresh() {
    return { v: 1, date: "", people: [ME], tasks: START.map(function (t) { return { id: t[0], s: t[1], o: t[2], x: t[3], a: t[4] ? 1 : 0, w: "", k: 0 }; }) };
  }
  function load() {
    var p;
    try { p = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { p = null; }
    if (!p || p.v !== 1 || !Array.isArray(p.people) || !Array.isArray(p.tasks)) { return fresh(); }
    var out = { v: 1, date: parse(p.date) ? p.date : "", people: [], tasks: [] }, ids = {};
    p.people.forEach(function (n) { n = clean(n, 40); if (n && out.people.length < MAXP && !has(out.people, n)) { out.people.push(n); } });
    p.tasks.forEach(function (t) {
      if (!t || out.tasks.length >= MAXT) { return; }
      var x = clean(t.x, 140), id = clean(t.id, 30);
      if (!x || !id || ids["_" + id] || !STAGES.some(function (s) { return s[0] === t.s; })) { return; }
      ids["_" + id] = 1;
      out.tasks.push({ id: id, s: t.s, o: OFFS.indexOf(t.o) > -1 ? t.o : null, x: x, a: t.a ? 1 : 0, w: out.people.indexOf(t.w) > -1 ? t.w : "", k: t.k ? 1 : 0 });
    });
    return out;
  }
  function has(list, n) { return list.some(function (p) { return p.toLowerCase() === n.toLowerCase(); }); }

  var plan = load(), show = "*", undo = null, saved = true;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(plan)); saved = true; } catch (e) { saved = false; }
  }
  var msg = $(".fp-msg");
  var acted = false;
  ["pointerdown", "keydown"].forEach(function (ev) { document.addEventListener(ev, function () { acted = true; }, { once: true, passive: true }); });
  function say(t, bad) {
    empty(msg); msg.className = "fp-msg" + (bad ? " bad" : "");
    msg.appendChild(el("span", "", t));
    if (acted && msg.scrollIntoView) { msg.style.setProperty("scroll-margin-top", "110px"); msg.scrollIntoView({ block: "nearest" }); }
    if (!bad && !saved) { msg.appendChild(el("span", "", "This browser is not letting us save, so print or copy the plan before you leave.")); }
  }
  function offer(t, back) {
    undo = back; say(t);
    var b = el("button", "fp-link", "Undo"); b.type = "button";
    b.addEventListener("click", function () { if (undo) { plan = undo; undo = null; save(); render(); say("Put back."); } });
    msg.appendChild(b);
  }
  function copyPlan() { return JSON.parse(JSON.stringify(plan)); }
  function options(sel, list, val) { list.forEach(function (o) { var e = el("option", "", o[1]); e.value = o[0]; sel.appendChild(e); }); sel.value = val; }
  function whoList() { return [["", "No one yet"]].concat(plan.people.map(function (p) { return ["p:" + p, p]; })); }
  function whenList() { return [["", "No date"]].concat(OFFS.map(function (o) { return [String(o), offText(o)]; })); }
  function visible() { return plan.tasks.filter(function (t) { return show === "*" || (show === "" ? !t.w : "p:" + t.w === show); }); }
  function order(a, b) { return (a.o == null ? 999 : a.o) - (b.o == null ? 999 : b.o); }

  function dueLine(t, node) {
    var mv = parse(plan.date); node.className = "fp-due";
    if (t.o == null) { node.textContent = "No due date"; return; }
    if (!mv) { node.textContent = "Set the moving day to see the date"; return; }
    var d = add(mv, t.o), late = d < today() && !t.k;
    node.textContent = fmt(d) + (late ? (mv >= today() ? ": do this now" : ": date has passed") : "");
    if (late) { node.className += " late"; }
  }

  function row(t) {
    var li = el("li", t.k ? "done" : ""), id = "fp-" + t.id;
    var cb = el("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!t.k;
    var box = el("div"), lb = el("label", "fp-t", t.x); lb.htmlFor = id; box.appendChild(lb);
    if (t.a) { box.appendChild(el("span", "fp-tag", "May need legal authority")); }
    var who = el("div", "fp-who"), ws = el("select"); ws.id = id + "-w";
    var wl = el("label", "fp-sr", "Who does it: " + t.x); wl.htmlFor = ws.id;
    options(ws, whoList(), t.w ? "p:" + t.w : ""); who.appendChild(wl); who.appendChild(ws);
    var when = el("div", "fp-when"), os = el("select"); os.id = id + "-o";
    var ol = el("label", "fp-sr", "When: " + t.x); ol.htmlFor = os.id;
    options(os, whenList(), t.o == null ? "" : String(t.o));
    var due = el("p", "fp-due"); dueLine(t, due); when.appendChild(ol); when.appendChild(os); when.appendChild(due);
    var x = el("button", "fp-x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Remove task: " + t.x);
    cb.addEventListener("change", function () { t.k = cb.checked ? 1 : 0; li.className = t.k ? "done" : ""; dueLine(t, due); save(); summary(); });
    ws.addEventListener("change", function () { t.w = ws.value ? ws.value.slice(2) : ""; save(); summary(); });
    os.addEventListener("change", function () { t.o = os.value === "" ? null : +os.value; dueLine(t, due); save(); summary(); });
    x.addEventListener("click", function () {
      var back = copyPlan(); plan.tasks = plan.tasks.filter(function (k) { return k.id !== t.id; });
      save(); render(); offer("Task removed.", back); var u = msg.querySelector("button"); if (u) { u.focus(); }
    });
    li.appendChild(cb); li.appendChild(box); li.appendChild(who); li.appendChild(when); li.appendChild(x);
    return li;
  }

  function people() {
    var ul = $(".fp-people"); empty(ul);
    plan.people.forEach(function (p) {
      var li = el("li"); li.appendChild(el("span", "", p));
      var x = el("button", "fp-x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Remove " + p);
      x.addEventListener("click", function () {
        var back = copyPlan(), n = 0; plan.people = plan.people.filter(function (q) { return q !== p; });
        plan.tasks.forEach(function (t) { if (t.w === p) { t.w = ""; n++; } });
        if (show === "p:" + p) { show = "*"; }
        save(); render(); offer(p + " removed." + (n ? " " + n + (n === 1 ? " job needs" : " jobs need") + " a new name." : ""), back); var u = msg.querySelector("button"); if (u) { u.focus(); }
      });
      li.appendChild(x); ul.appendChild(li);
    });
    var v = $("#fp-show"); empty(v); options(v, [["*", "Everyone"], ["", "No one yet"]].concat(whoList().slice(1)), show);
    var n = $("#fp-new-who"), keep = n.value; empty(n); options(n, whoList(), whoList().some(function (o) { return o[0] === keep; }) ? keep : "");
  }

  function summary() {
    var tot = plan.tasks.length, done = 0, un = 0, by = {};
    plan.people.forEach(function (p) { by["_" + p] = [0, 0]; });
    plan.tasks.forEach(function (t) { if (t.k) { done++; } if (!t.w) { un++; } else { by["_" + t.w][0]++; if (t.k) { by["_" + t.w][1]++; } } });
    var mv = parse(plan.date), s = tot + (tot === 1 ? " job" : " jobs") + ", " + done + " done, " + un + " with no name yet.", given = tot - un, top = null;
    if (mv) { var days = Math.round((mv - today()) / 864e5); s = (days > 1 ? days + " days to moving day. " : days === 1 ? "One day to moving day. " : days === 0 ? "Today is moving day. " : "Moving day was " + fmt(mv) + ". ") + s; }
    plan.people.forEach(function (p) { if (!top || by["_" + p][0] > by["_" + top][0]) { top = p; } });
    if (top && plan.people.length > 1 && given >= 6 && by["_" + top][0] > given / 2) { s += " " + top + " holds more than half of the jobs given out. Is that what everyone wants?"; }
    $(".fp-status").textContent = s;
    var ul = $(".fp-bars"), max = un; empty(ul);
    plan.people.forEach(function (p) { max = Math.max(max, by["_" + p][0]); });
    function bar(name, n, d, cls) {
      var li = el("li", cls || ""), tr = el("span", "fp-track"), a = el("i", "all"), b = el("i", "did");
      a.style.setProperty("--w", (max ? n / max * 100 : 0) + "%"); b.style.setProperty("--d", (max ? d / max * 100 : 0) + "%");
      tr.setAttribute("aria-hidden", "true"); tr.appendChild(a); tr.appendChild(b);
      li.appendChild(el("b", "", name)); li.appendChild(tr); li.appendChild(el("span", "", n + (n === 1 ? " job, " : " jobs, ") + d + " done")); ul.appendChild(li);
    }
    plan.people.forEach(function (p) { bar(p, by["_" + p][0], by["_" + p][1]); });
    var ud = plan.tasks.filter(function (t) { return !t.w && t.k; }).length;
    if (un) { bar("No one yet", un, ud, "none"); }
    printout();
  }

  function board() {
    var b = $(".fp-board"); empty(b); var vis = visible();
    STAGES.forEach(function (s) {
      var list = vis.filter(function (t) { return t.s === s[0]; }).sort(order); if (!list.length) { return; }
      var sec = el("section", "fp-stage"), h = el("h3", "", s[1]); h.id = "fp-h-" + s[0]; sec.setAttribute("aria-labelledby", h.id);
      h.appendChild(el("small", "", list.length + (list.length === 1 ? " job" : " jobs"))); sec.appendChild(h);
      var ul = el("ul", "fp-list"); list.forEach(function (t) { ul.appendChild(row(t)); }); sec.appendChild(ul); b.appendChild(sec);
    });
    if (!vis.length) { b.appendChild(el("p", "", show === "*" ? "No jobs yet. Add one below." : "No jobs here yet.")); }
  }

  function whoseList() { return show === "*" ? "Everyone" : show === "" ? "No one yet" : show.slice(2); }
  function when(t) { var mv = parse(plan.date); return t.o == null ? "No date" : mv ? fmt(add(mv, t.o)) : offText(t.o); }
  function printout() {
    var p = $(".fp-print"), mv = parse(plan.date); empty(p);
    p.appendChild(el("h2", "", "Family move plan: " + whoseList()));
    p.appendChild(el("p", "", "Moving day: " + (mv ? fmt(mv) : "not set") + ". Made with the Settlewell family move task planner, moversdenverco.com."));
    STAGES.forEach(function (s) {
      var list = visible().filter(function (t) { return t.s === s[0]; }).sort(order); if (!list.length) { return; }
      p.appendChild(el("h3", "", s[1]));
      var tb = el("table"), th = el("thead"), hr = el("tr"), bd = el("tbody");
      [["Done", "c"], ["Job", ""], ["Who", "w"], ["By", "d"]].forEach(function (c) { hr.appendChild(el("th", c[1], c[0])); }); th.appendChild(hr); tb.appendChild(th);
      list.forEach(function (t) { var r = el("tr"); r.appendChild(el("td", "", t.k ? "\u2611" : "\u2610")); r.appendChild(el("td", "", t.x + (t.a ? " (may need legal authority)" : ""))); r.appendChild(el("td", "", t.w || "")); r.appendChild(el("td", "", when(t))); bd.appendChild(r); });
      tb.appendChild(bd); p.appendChild(tb);
    });
  }
  function text() {
    var mv = parse(plan.date), L = ["Family move plan: " + whoseList(), "Moving day: " + (mv ? fmt(mv) : "not set")];
    STAGES.forEach(function (s) {
      var list = visible().filter(function (t) { return t.s === s[0]; }).sort(order); if (!list.length) { return; }
      L.push("", s[1].toUpperCase());
      list.forEach(function (t) { L.push("[" + (t.k ? "x" : " ") + "] " + t.x + " | " + (t.w || "No one yet") + " | " + when(t)); });
    });
    return L.join("\n");
  }
  function render() { $("#fp-date").value = plan.date; people(); board(); summary(); }

  /* calendar file (RFC 5545): all-day entries for open, dated jobs in the current view */
  function esc(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function fold(line) {
    var out = "", len = 0;
    Array.from(line).forEach(function (c) {
      var p = c.codePointAt(0), n = p < 128 ? 1 : p < 2048 ? 2 : p < 65536 ? 3 : 4;
      if (len + n > 74) { out += "\r\n "; len = 1; } out += c; len += n;
    });
    return out;
  }
  function ics(mv) {
    var stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""), n = 0;
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Settlewell//Family move task planner//EN", "CALSCALE:GREGORIAN"];
    visible().slice().sort(order).forEach(function (t) {
      if (t.o == null || t.k) { return; } n++;
      var d = add(mv, t.o);
      L.push("BEGIN:VEVENT", "UID:" + t.id + "-" + ymd(d) + "@moversdenverco.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + ymd(d), "DTEND;VALUE=DATE:" + ymd(add(d, 1)),
        "SUMMARY:" + esc(t.x + (t.w ? " (" + t.w + ")" : "")), "DESCRIPTION:" + esc("Family move plan. Moving day: " + fmt(mv) + "." + (t.a ? " May need legal authority." : "")), "TRANSP:TRANSPARENT", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return { n: n, s: L.map(fold).join("\r\n") + "\r\n" };
  }

  $("#fp-date").addEventListener("change", function () {
    var v = this.value, d = parse(v);
    if (v && !d) { say("Please enter a full, real date.", true); return; }
    plan.date = d ? v : ""; save(); board(); summary();
    if (d && d < today()) { say("That moving day has already passed. The plan still works for the settling-in jobs."); } else { say(d ? "Moving day set. Every due date moved with it." : "Moving day cleared."); }
  });
  $(".fp-people-form").addEventListener("submit", function (e) {
    e.preventDefault(); var i = $("#fp-name"), n = clean(i.value, 40);
    if (!n) { say("Type a name first.", true); i.focus(); return; }
    if (has(plan.people, n)) { say(n + " is already on the list.", true); return; }
    if (plan.people.length >= MAXP) { say("The planner holds up to " + MAXP + " people.", true); return; }
    plan.people.push(n); i.value = ""; save(); render(); say(n + " added."); i.focus();
  });
  $(".fp-add").addEventListener("submit", function (e) {
    e.preventDefault(); var i = $("#fp-new"), x = clean(i.value, 140);
    if (!x) { say("Type the job first.", true); i.focus(); return; }
    if (plan.tasks.length >= MAXT) { say("The planner holds up to " + MAXT + " jobs. Remove one to add another.", true); return; }
    var o = $("#fp-new-when").value, w = $("#fp-new-who").value;
    plan.tasks.push({ id: "u" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), s: $("#fp-new-stage").value, o: o === "" ? null : +o, x: x, a: 0, w: w ? w.slice(2) : "", k: 0 });
    if (show !== "*" && show !== w) { show = "*"; }
    i.value = ""; save(); render(); say("Job added."); i.focus();
  });
  $("#fp-show").addEventListener("change", function () { show = this.value; board(); summary(); });
  $(".fp-go-print").addEventListener("click", function () { printout(); window.print(); });
  $(".fp-go-ics").addEventListener("click", function () {
    var mv = parse(plan.date); if (!mv) { say("Set the moving day first, so the calendar has real dates.", true); $("#fp-date").focus(); return; }
    var f = ics(mv); if (!f.n) { say("There are no open jobs with dates in this view.", true); return; }
    var url = URL.createObjectURL(new Blob([f.s], { type: "text/calendar;charset=utf-8" })), a = el("a");
    a.href = url; a.download = "family-move-plan.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    say("Calendar file ready: " + f.n + (f.n === 1 ? " job" : " jobs") + ". Open it to add the dates.");
  });
  $(".fp-go-copy").addEventListener("click", function () {
    var t = text();
    function old() {
      var a = el("textarea"); a.value = t; a.className = "fp-sr"; a.setAttribute("aria-label", "Plan text"); root.appendChild(a); a.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } a.remove();
      say(ok ? "List copied. Paste it into an email or a message." : "Copying is blocked in this browser. Use Print instead.", !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { say("List copied. Paste it into an email or a message."); }, old); } else { old(); }
  });
  $(".fp-go-clear").addEventListener("click", function () {
    var back = copyPlan(); plan = fresh(); show = "*"; saved = true;
    try { localStorage.removeItem(KEY); } catch (e) { /* storage off */ }
    render(); offer("Your plan has been cleared from this browser.", back);
  });
  $(".fp-send").addEventListener("click", function () {
    var f = document.querySelector("#quote form[data-lead]"); if (!f) { location.href = "#quote"; return; }
    var un = plan.tasks.filter(function (t) { return !t.w && !t.k; }).length, mv = parse(plan.date);
    if (f.elements.notes) { f.elements.notes.value = "Family helping a parent move." + (mv ? " Moving day: " + fmt(mv) + "." : "") + " " + plan.tasks.length + " jobs in our plan, " + un + " still need someone. We may want help with: "; }
    if (f.elements.move_date && mv && mv >= today()) { f.elements.move_date.value = plan.date; }
    var mt = f.elements.move_type; if (mt) { for (var i = 0; i < mt.options.length; i++) { if (mt.options[i].text === "Helping a parent move") { mt.selectedIndex = i; } } }
    var qc = document.getElementById("quote"), tip = qc.querySelector(".tool-prefilled"); if (tip) { tip.hidden = false; }
    qc.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (f.elements.name) { setTimeout(function () { f.elements.name.focus({ preventScroll: true }); }, 350); }
  });

  options($("#fp-new-stage"), STAGES, "decide");
  options($("#fp-new-when"), whenList(), "-28");
  render();
})();
