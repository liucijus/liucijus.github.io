(() => {
  const PRAISE = ["Šaunuolė!", "Puiku!", "Teisingai!", "Labai gerai!", "Super!"];
  const RETRY = ["Bandyk dar!", "Beveik! Pabandyk sukeisti.", "Dar ne visai, bandyk dar."];

  const slotsEl = document.getElementById("slots");
  const poolEl = document.getElementById("pool");
  const pictureEl = document.getElementById("picture");
  const msgEl = document.getElementById("message");
  const scoreEl = document.getElementById("score");
  const nextBtn = document.getElementById("next");
  const caseBtn = document.getElementById("case");
  const easyBtn = document.getElementById("easy");

  let parts = [];   // correct syllables in order
  let tiles = [];   // [{ id, text }]
  let slots = [];   // slots[i] = tile id or null
  let pool = [];    // tile ids in display order
  let solved = false, firstTry = true, score = 0, lastWord = "";
  let lower = false;
  let easy = false;
  try {
    lower = localStorage.getItem("raides-lower") === "1";
    easy = localStorage.getItem("skiemenys-easy") === "1";
  } catch {}

  // Easy mode: only words where every syllable is exactly 2 letters.
  const isEasy = ([w]) => w.split("-").every(p => [...p].length === 2);
  const wordList = () => (easy ? LT_SYLLABLE_WORDS.filter(isEasy) : LT_SYLLABLE_WORDS);

  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const show = s => (lower ? s.toLowerCase() : s);
  const textOf = ids => ids.map(id => tiles[id].text).join("");

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- rounds ----------

  function newRound() {
    const list = wordList();
    let entry;
    do { entry = pick(list); } while (list.length > 1 && entry[0] === lastWord);
    lastWord = entry[0];
    parts = entry[0].split("-");
    pictureEl.textContent = entry[1];

    tiles = parts.map((text, id) => ({ id, text }));
    const word = parts.join("");
    const ids = tiles.map(t => t.id);
    do { pool = shuffle(ids); } while (textOf(pool) === word && new Set(parts).size > 1);

    slots = Array(parts.length).fill(null);
    solved = false;
    firstTry = true;
    nextBtn.hidden = true;
    setMessage("");
    render();
  }

  // ---------- rendering ----------

  function tileEl(id) {
    const el = document.createElement("div");
    el.className = "tile";
    el.textContent = show(tiles[id].text);
    el.dataset.id = id;
    if (!solved) el.addEventListener("pointerdown", startDrag);
    return el;
  }

  function render() {
    slotsEl.innerHTML = "";
    slotsEl.classList.toggle("win", solved);
    slots.forEach((id, i) => {
      const s = document.createElement("div");
      s.className = "slot";
      s.dataset.slot = i;
      if (id !== null) s.appendChild(tileEl(id));
      slotsEl.appendChild(s);
    });
    poolEl.innerHTML = "";
    pool.forEach(id => poolEl.appendChild(tileEl(id)));
    poolEl.hidden = solved;
    caseBtn.textContent = lower ? "ABC" : "abc";
    easyBtn.setAttribute("aria-pressed", easy);
  }

  function setMessage(text, kind = "") {
    msgEl.textContent = text;
    msgEl.className = "message " + kind;
  }

  // ---------- moves ----------

  function moveToSlot(id, target) {
    const from = slots.indexOf(id);
    const occupant = slots[target];
    if (from >= 0) {
      if (from === target) return;
      slots[from] = occupant;              // swap (may be null)
    } else {
      pool.splice(pool.indexOf(id), 1);
      if (occupant !== null) pool.push(occupant);
    }
    slots[target] = id;
  }

  function moveToPool(id) {
    const from = slots.indexOf(id);
    if (from < 0) return;
    slots[from] = null;
    pool.push(id);
  }

  // Tap without dragging: pool → first empty slot, slot → back to pool.
  function tap(id) {
    if (slots.includes(id)) moveToPool(id);
    else {
      const empty = slots.indexOf(null);
      if (empty >= 0) moveToSlot(id, empty);
    }
  }

  function afterMove() {
    slotsEl.classList.remove("wrong");
    if (slots.includes(null)) { setMessage(""); render(); return; }

    // Compare text, so identical syllables (MA-MA) work in any order.
    if (textOf(slots) === parts.join("")) {
      solved = true;
      if (firstTry) score++;
      scoreEl.textContent = score;
      setMessage(pick(PRAISE), "ok");
      render();
      nextBtn.hidden = false;
      nextBtn.focus();
    } else {
      firstTry = false;
      render();
      void slotsEl.offsetWidth;            // restart the shake animation
      slotsEl.classList.add("wrong");
      setMessage(pick(RETRY), "bad");
    }
  }

  // ---------- drag & drop (pointer events: mouse + touch) ----------

  let drag = null;

  function startDrag(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    const src = e.currentTarget;
    const rect = src.getBoundingClientRect();
    drag = {
      id: Number(src.dataset.id), src, ghost: null,
      startX: e.clientX, startY: e.clientY,
      offX: e.clientX - rect.left, offY: e.clientY - rect.top,
      width: rect.width, moved: false, over: null,
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", cancelDrag);
  }

  function onMove(e) {
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
      drag.moved = true;
      const g = drag.src.cloneNode(true);
      g.classList.add("dragging");
      g.style.width = drag.width + "px";
      document.body.appendChild(g);
      drag.ghost = g;
      drag.src.classList.add("ghost");
    }
    drag.ghost.style.left = e.clientX - drag.offX + "px";
    drag.ghost.style.top = e.clientY - drag.offY + "px";

    const target = dropTargetAt(e.clientX, e.clientY);
    if (target !== drag.over) {
      drag.over?.classList.remove("over");
      target?.classList.add("over");
      drag.over = target;
    }
  }

  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el?.closest(".slot") || el?.closest(".pool") || null;
  }

  function endDrag(e) {
    if (!drag) return;
    const { id, moved } = drag;
    const target = moved ? dropTargetAt(e.clientX, e.clientY) : null;
    cleanupDrag();

    if (!moved) tap(id);
    else if (target?.classList.contains("slot")) moveToSlot(id, Number(target.dataset.slot));
    else moveToPool(id);                   // dropped on pool or outside
    afterMove();
  }

  function cancelDrag() { cleanupDrag(); render(); }

  function cleanupDrag() {
    drag.ghost?.remove();
    drag.src.classList.remove("ghost");
    drag.over?.classList.remove("over");
    drag = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", cancelDrag);
  }

  // ---------- buttons ----------

  caseBtn.addEventListener("click", () => {
    lower = !lower;
    try { localStorage.setItem("raides-lower", lower ? "1" : "0"); } catch {}
    render();
  });
  easyBtn.addEventListener("click", () => {
    easy = !easy;
    try { localStorage.setItem("skiemenys-easy", easy ? "1" : "0"); } catch {}
    newRound();
  });
  nextBtn.addEventListener("click", newRound);
  newRound();
})();
