/* Settlewell senior move cost builder. Pure client-side; nothing is sent unless the user adds it to the quote form.
   Billing descriptions follow this site's own guides; rules from the Colorado PUC consumer page,
   4 CCR 723-6-6608 (written estimate 24 hours ahead, 110 percent limit) and FMCSA Protect Your Move (checked December 2026).
   No prices: no two credible public sources agree on a Denver range. */
(function () {
  "use strict";
  var root = document.getElementById("cost-builder");
  if (!root) { return; }
  var form = root.querySelector("form.cb-in");
  function v(n) { var f = form.elements[n]; if (!f) { return ""; } return f.type === "checkbox" ? (f.checked ? "yes" : "") : f.value; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (txt) { e.textContent = txt; } return e; }
  function clear(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }
  var LINES = {
    movers: ["Moving crew and truck", "Usually billed by the hour for the crew and truck, with a minimum. Ask for crew size, hourly rate, minimum, how travel time is billed, materials, and the estimate total with its basis."],
    packing: ["Packing", "Extra crew hours plus boxes and paper. Ask which rooms are included and how fragile items, china and collections are handled."],
    setup: ["Unpacking and setup", "Crew time at the new home: beds assembled, furniture placed to the floor plan, boxes unpacked. Ask for it as its own line."],
    smm: ["Senior move manager", "By the hour or one project price. Ask for the scope in writing, any minimum, and whether vendor bills (movers, estate sale, hauler) are included or paid separately."],
    estate: ["Estate sale", "Commonly a share of sales, sometimes with a minimum. Ask what happens to items that do not sell and when you are paid."],
    donate: ["Donation pickup", "From free to a small fee, depending on the organization and the items. Ask what they will not take."],
    haul: ["Cleanout or hauling", "By volume or by load. Ask what is included in a load and whether stairs or a long carry cost extra."],
    storage: ["Storage", "Ask the monthly rate, any access or handling fees, and whether the mover charges to take items in and out."]
  };
  function render() {
    var lines = root.querySelector(".cb-lines"), drv = root.querySelector(".cb-drivers"), rules = root.querySelector(".cb-rules"), sum = root.querySelector(".cb-sum");
    clear(lines); clear(drv); clear(rules); clear(sum);
    var picked = Object.keys(LINES).filter(function (k) { return v(k); });
    var from = v("from"), to = v("to"), dist = v("dist"), help = v("help");
    if (!picked.length) { lines.appendChild(el("li", "", "Tick at least one service to see its line.")); }
    picked.forEach(function (k) {
      var li = el("li"); li.appendChild(el("strong", "", LINES[k][0] + ". ")); li.appendChild(document.createTextNode(LINES[k][1])); lines.appendChild(li);
    });
    var d = [];
    if (help === "none") { d.push("Little family help nearby: sorting and packing will be paid hours. A move manager or crew packing can keep it on schedule."); }
    if (help !== "lots" && from === "large") { d.push("A larger house usually means more sorting before the crew arrives. Finish the keep list first; crews bill while decisions get made."); }
    if (from === "large" && (to === "al" || to === "il")) { d.push("A house to a senior apartment is a big step down in space. Measure the new floor plan so only what fits goes on the truck."); }
    if (v("stairs")) { d.push("Stairs with no elevator add time to every trip, at either end."); }
    if (v("hours")) { d.push("Community move-in hours and elevator booking can stretch the day. Share the written rules with every company that quotes."); }
    if (v("carry")) { d.push("A long walk from truck to door adds time per trip. Tell movers the distance."); }
    if (v("stops")) { d.push("Each extra stop adds drive time plus another load or unload."); }
    if (v("setup")) { d.push("Setup takes real time but matters most on day one: bed, bathroom, phone and lamp first."); }
    if (!d.length) { d.push("Nothing on your list stands out. Get the community rules in writing and keep the keep list short."); }
    d.forEach(function (t) { drv.appendChild(el("li", "", t)); });
    var r = [];
    if (dist === "interstate") {
      r.push("A move to or from another state is regulated by FMCSA. Check the mover's federal registration and read Your Rights and Responsibilities When You Move before you sign.");
    } else {
      r.push("Colorado movers need a PUC permit. Ask for the permit number and check it.");
      r.push("The written estimate must come at least 24 hours before the move, and at delivery the mover can collect no more than 110 percent of it unless you both sign an amended estimate.");
    }
    if (v("smm")) { r.push("NASMM members are expected to give a written estimate before payment is due. Ask any move manager for the scope and price in writing."); }
    r.push("Medicare does not pay for movers, packers or move managers. Pay by a method that leaves a record, and never by gift card.");
    r.forEach(function (t) { rules.appendChild(el("li", "", t)); });
    var LAB = { apt: "apartment or condo", small: "1-2 bedroom house", large: "3+ bedroom house", smaller: "a smaller home", il: "independent living", al: "assisted living or memory care", family: "a family member's home", local: "Denver area", co: "elsewhere in Colorado", interstate: "another state" };
    var head = el("p", "cb-big", picked.length + " line item" + (picked.length === 1 ? "" : "s") + " to request");
    sum.appendChild(head);
    sum.appendChild(el("p", "", "From a " + LAB[from] + " to " + LAB[to] + ", " + LAB[dist] + ". Ask every company for the same lines so the estimates compare."));
    var access = ["stairs", "hours", "carry", "stops"].filter(function (k) { return v(k); });
    var note = "Cost sheet: from " + LAB[from] + " to " + LAB[to] + " (" + LAB[dist] + "). Services: " + picked.map(function (k) { return LINES[k][0]; }).join(", ") + "." +
      (access.length ? " Access: " + access.map(function (k) { return { stairs: "stairs, no elevator", hours: "community move-in hours/elevator booking", carry: "long carry", stops: "extra stop" }[k]; }).join(", ") + "." : "") +
      " Family help: " + { lots: "plenty", some: "some", none: "little" }[help] + ".";
    root.setAttribute("data-summary", note.slice(0, 600));
    root.setAttribute("data-type", { smaller: "Downsizing to a smaller home", il: "Moving to independent living", al: "Moving to assisted living or memory care", family: "Moving in with family" }[to] || "");
  }
  form.addEventListener("change", render);
  form.addEventListener("input", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  root.querySelector(".cb-print").addEventListener("click", function () { window.print(); });
  root.querySelector(".cb-send").addEventListener("click", function () {
    var f = document.querySelector("#quote form[data-lead]");
    if (!f) { location.href = "#quote"; return; }
    if (f.elements.notes) { f.elements.notes.value = root.getAttribute("data-summary") || ""; }
    var mt = f.elements.move_type, want = root.getAttribute("data-type");
    if (mt && want) { for (var i = 0; i < mt.options.length; i++) { if (mt.options[i].text === want) { mt.selectedIndex = i; } } }
    var qc = document.getElementById("quote"), tip = qc.querySelector(".tool-prefilled"); if (tip) { tip.hidden = false; }
    qc.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (f.elements.name) { setTimeout(function () { f.elements.name.focus({ preventScroll: true }); }, 350); }
  });
  render();
})();
