/* The talk deck's controls. After the Manim kit's deck.js (one section of #deck at a
   time, the hash names it) with the Game AI deck's speaker notes (N), plus:
   - a clicker or the arrow keys step through a slide's animation first, then move on;
   - C shows only the slides in the 12-minute NetSci cut (data-netsci);
   - T cycles the theme; the bar shows the time since the first move.
   Holds no number but 0 and 1 (BUILDER-SPEC D3): the clock's tick comes from the
   page's talk-labels, and minutes are formatted by Intl. */
(function () {
  "use strict";
  const labels = JSON.parse(document.getElementById("talk-labels").textContent);
  const all = [...document.querySelectorAll("#deck > section")];
  const pick = document.getElementById("nav-pick");
  const count = document.getElementById("nav-count");
  const clock = document.getElementById("nav-clock");
  const bNotes = document.getElementById("nav-notes");
  const bCut = document.getElementById("nav-cut");
  const theme = document.getElementById("nav-theme");
  let cur = all[0], started = null;

  const shown = () => document.body.classList.contains("cut") ? all.filter(s => s.hasAttribute("data-netsci")) : all;
  function fillPick() {
    pick.textContent = "";
    shown().forEach((s, k) => {
      const o = document.createElement("option");
      o.value = s.id;
      o.textContent = (k + 1) + ". " + s.dataset.title;
      pick.appendChild(o);
    });
  }
  function controls(s) {
    const root = s.querySelector("[data-manim][data-steps]");
    if (!root) return null;
    const [back, , next, restart] = root.querySelectorAll(".mp-ctl button");
    return { root, back, next, restart };
  }
  function show(s, push) {
    if (!s) return;
    cur = s;
    all.forEach(x => x.classList.toggle("cur", x === cur));
    const list = shown(), k = list.indexOf(cur);
    count.textContent = labels.count.replace("{n}", String(k + 1)).replace("{of}", String(list.length));
    pick.value = cur.id;
    if (window.ManimPlayers) window.ManimPlayers.stopAll();
    const c = controls(cur);
    if (c) c.restart.click();
    if (push !== false && location.hash !== "#" + cur.id) history.replaceState(null, "", "#" + cur.id);
  }
  function step(dir) {
    if (started === null) started = Date.now();
    const list = shown(), k = list.indexOf(cur), c = controls(cur);
    if (c) {
      const at = Number(c.root.dataset.step), of = Number(c.root.dataset.steps);
      if (dir > 0 && at < of) { c.next.click(); return; }
      if (dir < 0 && at > 1) { c.back.click(); return; }
    }
    show(list[k + dir]);
  }
  function fromHash() {
    const s = all.find(x => "#" + x.id === location.hash);
    show(s || shown()[0], false);
  }
  function toggle(button, cls) {
    const on = document.body.classList.toggle(cls);
    button.setAttribute("aria-pressed", String(on));
  }

  document.getElementById("nav-prev").addEventListener("click", () => step(-1));
  document.getElementById("nav-next").addEventListener("click", () => step(1));
  pick.addEventListener("change", () => show(all.find(s => s.id === pick.value)));
  bNotes.addEventListener("click", () => toggle(bNotes, "show-notes"));
  bCut.addEventListener("click", () => {
    toggle(bCut, "cut");
    fillPick();
    if (!shown().includes(cur)) show(shown().find(s => all.indexOf(s) > all.indexOf(cur)) || shown()[0]);
    else show(cur);
  });
  theme.addEventListener("change", () => {
    if (theme.value === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.value;
  });
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("select, input, textarea")) return;
    const fwd = ["ArrowRight", "PageDown", " ", "ArrowDown"], back = ["ArrowLeft", "PageUp", "ArrowUp"];
    if (fwd.includes(e.key)) { e.preventDefault(); step(1); }
    else if (back.includes(e.key)) { e.preventDefault(); step(-1); }
    else if (e.key === "Home") show(shown()[0]);
    else if (e.key === "End") show(shown()[shown().length - 1]);
    else if (e.key === "n" || e.key === "N") bNotes.click();
    else if (e.key === "c" || e.key === "C") bCut.click();
    else if (e.key === "t" || e.key === "T") {
      const opts = [...theme.options], k = opts.findIndex(o => o.value === theme.value);
      theme.value = opts[(k + 1) % opts.length].value;
      theme.dispatchEvent(new Event("change"));
    }
  });
  /* The player catches ← and → itself when one of its buttons has focus; send the
     focus back to the page so the clicker always reaches the deck. */
  document.addEventListener("click", e => { if (e.target.closest(".mp-ctl")) e.target.blur(); });

  const mmss = new Intl.DateTimeFormat(undefined, { minute: "2-digit", second: "2-digit", timeZone: "UTC" });
  setInterval(() => {
    if (started !== null) clock.textContent = labels.elapsed.replace("{t}", mmss.format(new Date(Date.now() - started)));
  }, labels.tick_ms);

  addEventListener("hashchange", fromHash);
  fillPick();
  fromHash();
  /* A player that loads after its slide is shown starts its first step then. */
  new MutationObserver(() => { const c = controls(cur); if (c && !c.root.dataset.begun) { c.root.dataset.begun = ""; c.restart.click(); } })
    .observe(document.getElementById("deck"), { subtree: true, attributes: true, attributeFilter: ["data-steps"] });
})();
