/* Settlewell senior move planner: builds a dated, printable plan from the move date and the family's situation.
   Pure client-side. Check marks are kept on this device only (localStorage), never sent anywhere.
   USPS facts: a change of address can be filed up to 90 days before the move (USPS FAQ, "Change of Address - The Basics");
   allow at least 7-10 business days for it to take effect (usps.com/manage/forward.htm). */
(function () {
  "use strict";
  var root = document.getElementById("move-planner");
  if (!root) { return; }
  var form = root.querySelector("form.sw-in");
  var list = root.querySelector(".sw-plan");
  var KEY = "settlewell-plan-checks";
  var checks = {};
  try { checks = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { checks = {}; }

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function fmt(d) { return DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()] + " " + d.getDate(); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function v(n) { var f = form.elements[n]; if (!f) { return ""; } if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; } return f.type === "checkbox" ? (f.checked ? f.value : "") : f.value; }

  // Standard stages, in weeks before moving day (negative = after). Matches the 12-week timeline on this page.
  function stages(o) {
    var living = o.dest === "il" || o.dest === "al";
    var S = [
      { w: 12, t: "Picture the new home", tasks: [
        "Get the new floor plan with measurements, or visit with a tape measure.",
        "Choose the few anchor pieces that must come: the bed, a favorite chair, a small table.",
        living ? "Ask the community for its move-in packet: unit floor plan, move-in days and hours, elevator booking, insurance certificate rules for movers, and items it does not allow." :
          o.dest === "family" ? "Agree with the family on which room is theirs and what furniture already fills it." : "Ask the new building or HOA for its move-in rules if it is a condo or townhome."
      ] },
      { w: 11, t: "Build the team", tasks: [
        "Decide who does what: family, a senior move manager, a mover, or a mix. Name one point person for scheduling.",
        o.help === "far" ? "Book a video walk-through estimate so family members in other cities can watch and ask questions." : "Request written estimates. In-home or video walk-throughs give a more accurate number than a phone price.",
        "Check each mover's Colorado PUC permit. Permitted household goods movers have a permit number that starts with HHG."
      ] },
      { w: 9, t: "Sort the spaces used least", tasks: [
        "Start with the basement, garage, attic and spare rooms, in sessions of an hour or two.",
        "Sort into keep, family, sell or donate, and discard. Schedule donation pickups as piles grow.",
        "Set aside paint, chemicals and old electronics for proper disposal, not the trash."
      ] },
      { w: 6, t: "Paperwork and booking", tasks: [
        "Book the mover once the date is firm. Ask for a weekday morning if the schedule allows.",
        "Gather important documents into one folder that travels with a person, not the truck.",
        "Arrange phone, internet and utility transfers or new service."
      ] },
      { w: 4, t: "The rooms you live in", tasks: [
        "Sort the living room, dining room and the less-used parts of the kitchen. Pack the keep pile first.",
        "Label boxes by their room in the new home.",
        "Ask the pharmacy about timing refills around the move."
      ] },
      { w: 2, t: "Confirm everything", tasks: [
        "Reconfirm the date, arrival time and crew size with the mover.",
        "Confirm the elevator reservation, move-in hours and key pickup with the new building.",
        "Pack a first-night bag and a first-week box. Keep both with you.",
        "Plan where the person moving will rest during loading, somewhere quiet and comfortable."
      ] },
      { w: 0, t: "Moving day", tasks: [
        "Walk the house with the crew leader: what goes, what stays, what goes to family.",
        "Keep the documents folder and medications with a person all day.",
        "Before the truck leaves, check every closet, cabinet, drawer and the garage."
      ] },
      { w: -2, t: "The first two weeks", tasks: [
        "Night one: bed made, bathroom stocked, a lamp and night light by the bed, phone charging.",
        "Unpack at the pace of the person living there. Photos and art a few at a time.",
        "Finish clearing the old home, do the final walk-through and return keys."
      ] }
    ];
    // situation extras
    if (o.help === "far") {
      S[1].tasks.push("Set up one shared checklist and a standing weekly video call so everyone sees the same plan.");
      S[5].tasks.push("Name a local person who will be at both homes on moving day, even if family flies in.");
    }
    if (o.help === "none") {
      S[1].tasks.push("Ask movers whether they offer packing, and consider a senior move manager for sorting and settling in.");
    }
    if (o.dest === "al") {
      S[0].tasks.push("Ask what paperwork the community needs finished before move-in day, and by when.");
      S[4].tasks.push("Label clothing and personal items if the community asks residents to.");
    }
    if (o.sell) {
      S[0].tasks.push("Talk with your real estate agent about whether the house will be listed before or after it is cleared.");
      S[6].tasks.push("Leave anything promised to the buyer, and photograph each room once it is empty.");
    }
    if (o.estate) {
      S[3].tasks.push("Book the estate sale or consignment company now; good dates fill. Agree what must be gone before the sale.");
      S[2].tasks.push("Mark sale items with tape or tags as you sort so they are not packed by mistake.");
    }
    return S;
  }

  function build() {
    while (list.firstChild) { list.removeChild(list.firstChild); }
    var note = root.querySelector(".sw-note");
    var dv = v("move_date");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dv)) { note.textContent = "Pick a moving day to build your plan."; return; }
    var p = dv.split("-"), move = new Date(+p[0], +p[1] - 1, +p[2]);
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var daysLeft = Math.round((move - today) / 86400000);
    if (daysLeft < 0) { note.textContent = "That date has passed. Pick a future moving day."; return; }
    var o = { dest: v("dest"), help: v("help"), sell: !!v("sell"), estate: !!v("estate") };
    var weeks = daysLeft / 7;
    var S = stages(o);
    var mode;
    if (weeks >= 12) { mode = "full"; note.textContent = "You have " + Math.floor(weeks) + " weeks. That is enough for the full plan" + (weeks >= 14 ? ", with room to start sorting early at a gentle pace." : "."); }
    else if (daysLeft >= 21) { mode = "compressed"; note.textContent = "You have about " + Math.floor(weeks) + " weeks, so the plan keeps the same order and shortens each stage. Bring in more help for sorting."; }
    else { mode = "short"; note.textContent = "Short notice: " + daysLeft + " day" + (daysLeft === 1 ? "" : "s") + ". The plan moves the essentials first and sorts the rest after the move."; }
    if (mode === "short") {
      S = [
        { d: 0, t: "Today: decide the essentials", tasks: ["What must be in the new place on the first night? Bed, chair, clothes, medications, glasses, phone.", "Call for help now: movers who offer packing, a senior move manager, or several family members."] },
        { d: Math.min(2, daysLeft), t: "Next two days: book and gather", tasks: ["Book the mover and ask for a written estimate; Colorado movers must give one before the move.", "Gather the documents folder and medications.", o.dest === "il" || o.dest === "al" ? "Get the community's move-in rules and elevator time." : "Confirm move-in rules and parking at the new address."] },
        { d: daysLeft, t: "Moving day: essentials first", tasks: ["Move and set up the bedroom and bathroom first, so the first night is comfortable.", "Keep the documents folder and medications with a person all day."] },
        { d: daysLeft + 14, t: "The weeks after: sort the rest", tasks: ["Empty the old home over the following weeks, with the person moving weighing in by phone or visit.", "File the change of address with USPS and update Social Security and Medicare."] }
      ];
    }
    S.forEach(function (st, i) {
      var date;
      if (mode === "short") { date = addDays(today, st.d); }
      else if (mode === "full") { date = addDays(move, -st.w * 7); }
      else { date = st.w > 0 ? addDays(move, -Math.round(st.w / 12 * daysLeft)) : addDays(move, -st.w * 7); }
      if (date < today) { date = today; }
      var li = document.createElement("li"); li.className = "sw-stage" + (st.w === 0 || (mode === "short" && i === 2) ? " day" : "");
      var when = document.createElement("p"); when.className = "sw-when"; when.textContent = (st.w === 0 || (mode === "short" && i === 2)) ? fmt(move) : (st.w < 0 || (mode === "short" && i === 3) ? "From " + fmt(addDays(move, 1)) : "By " + fmt(date));
      var h = document.createElement("h3"); h.textContent = st.t;
      var ul = document.createElement("ul");
      st.tasks.forEach(function (t, k) {
        var id = "sw-" + i + "-" + k, key = st.t + "|" + t.slice(0, 40);
        var row = document.createElement("li");
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!checks[key];
        cb.addEventListener("change", function () { if (cb.checked) { checks[key] = 1; } else { delete checks[key]; } try { localStorage.setItem(KEY, JSON.stringify(checks)); } catch (e) { /* storage off */ } });
        var lb = document.createElement("label"); lb.htmlFor = id; lb.textContent = t;
        row.appendChild(cb); row.appendChild(lb); ul.appendChild(row);
      });
      li.appendChild(when); li.appendChild(h); li.appendChild(ul); list.appendChild(li);
    });
    // USPS line with real dates (skip in short mode where it is in the after-move stage)
    var usps = root.querySelector(".sw-usps");
    if (mode !== "short") {
      var earliest = addDays(move, -90), fileBy = addDays(move, -14);
      usps.hidden = false;
      usps.querySelector("span").textContent = "File the USPS change of address between " + fmt(earliest < today ? today : earliest) + " and " + fmt(fileBy < today ? today : fileBy) +
        ". USPS accepts it up to 90 days ahead and says to allow at least 7 to 10 business days for it to take effect.";
    } else { usps.hidden = true; }
    var destTxt = { home: "downsizing to a smaller home", il: "moving to independent living", al: "moving to assisted living or memory care", family: "moving in with family" }[o.dest];
    var helpTxt = { near: "family nearby", far: "family helping from out of town", none: "no family helping" }[o.help];
    root.setAttribute("data-summary", ("Senior move planner: " + destTxt + ", move date " + fmt(move) + " (" + daysLeft + " days away), " + helpTxt +
      (o.sell ? ", selling the house" : "") + (o.estate ? ", estate sale or consignment planned" : "") + "." + (mode === "short" ? " Short notice." : "")).slice(0, 600));
    root.setAttribute("data-type", { home: "Downsizing to a smaller home", il: "Moving to independent living", al: "Moving to assisted living or memory care", family: "Moving in with family" }[o.dest]);
    root.setAttribute("data-date", dv);
    root.querySelector(".sw-printhead").textContent = "Moving day: " + fmt(move) + ", " + move.getFullYear() + " · " + destTxt + " · " + helpTxt;
  }

  form.addEventListener("change", build);
  form.addEventListener("input", function (e) { if (e.target.type === "date") { build(); } });
  form.addEventListener("submit", function (e) { e.preventDefault(); build(); });
  root.querySelector(".sw-print").addEventListener("click", function () { window.print(); });
  var big = root.querySelector(".sw-big");
  big.addEventListener("click", function () {
    var on = root.classList.toggle("large");
    big.setAttribute("aria-pressed", on ? "true" : "false");
  });
  root.querySelector(".sw-send").addEventListener("click", function () {
    var f = document.querySelector("#quote form[data-lead]");
    if (!f) { location.href = "#quote"; return; }
    if (f.elements.notes) { f.elements.notes.value = root.getAttribute("data-summary") || ""; }
    var sel = f.elements.move_type, want = root.getAttribute("data-type");
    if (sel) { for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].text === want) { sel.selectedIndex = i; } } }
    if (f.elements.move_date && root.getAttribute("data-date")) { f.elements.move_date.value = root.getAttribute("data-date"); }
    var qc = document.getElementById("quote"), tip = qc.querySelector(".sw-prefilled"); if (tip) { tip.hidden = false; }
    qc.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (f.elements.name) { setTimeout(function () { f.elements.name.focus({ preventScroll: true }); }, 350); }
  });
  var di = form.elements.move_date, now = new Date();
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  di.min = iso(now);
  if (!di.value) { di.value = iso(addDays(now, 84)); }
  build();
})();
