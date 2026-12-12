const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const search = document.getElementById("search");
const tabs = document.getElementById("tabs");
const modal = document.getElementById("modal");

const TYPE_LABELS = { plugin: "Plugin", skill: "Skill", mcp: "Connector" };

let activeType = "all";
let currentCommand = "";
let lastFocus = null;

// Show how many items are in each tab, e.g. "Skills (3)".
function updateTabCounts() {
  tabs.querySelectorAll("button").forEach((b) => {
    const t = b.dataset.type;
    const n = t === "all" ? CATALOG.length : CATALOG.filter((i) => i.type === t).length;
    if (!b.dataset.label) b.dataset.label = b.textContent;
    b.innerHTML = `${b.dataset.label} <span class="count">${n}</span>`;
  });
}

// Show the cards that match the search box and the chosen tab.
function render() {
  const q = search.value.trim().toLowerCase();
  const items = CATALOG.filter((item) => {
    const typeOk = activeType === "all" || item.type === activeType;
    const text = `${item.name} ${item.description} ${item.author} ${TYPE_LABELS[item.type]}`.toLowerCase();
    return typeOk && text.includes(q);
  });

  grid.innerHTML = "";
  empty.hidden = items.length > 0;

  for (const item of items) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <span class="badge ${item.type}">${TYPE_LABELS[item.type]}</span>
      <h3></h3>
      <p class="by"></p>
      <p class="desc"></p>
      <div class="actions">
        <button class="btn">Add to Claude</button>
        <a target="_blank" rel="noopener">View source ↗</a>
      </div>`;
    // textContent keeps catalog text from being treated as HTML.
    card.querySelector("h3").textContent = item.name;
    card.querySelector(".by").textContent = `by ${item.author}`;
    card.querySelector(".desc").textContent = item.description;
    card.querySelector("a").href = item.source;
    const btn = card.querySelector(".btn");
    btn.addEventListener("click", () => addToClaude(item, btn));
    grid.appendChild(card);
  }
}

// Copy the install command(s) and show where to paste them.
async function addToClaude(item, btn) {
  currentCommand = item.steps.join("\n");
  const ok = await copy(currentCommand);

  if (btn) {
    btn.textContent = ok ? "Copied ✓" : "Add to Claude";
    setTimeout(() => (btn.textContent = "Add to Claude"), 1600);
  }

  const copied = document.getElementById("modal-copied");
  copied.textContent = ok ? "✓ Copied to your clipboard" : "Copy the command below (your browser blocked auto-copy).";
  copied.classList.toggle("warn", !ok);

  document.getElementById("modal-title").textContent = `Add ${item.name}`;
  document.getElementById("modal-cmd").textContent = currentCommand;

  const many = item.steps.length > 1;
  if (item.where === "claude") {
    document.getElementById("modal-where").innerHTML =
      "<strong>Paste this inside Claude Code</strong> (open your terminal and type <code>claude</code> first).";
    document.getElementById("modal-hint").textContent = many
      ? "Run each line one at a time. The first line only needs to be done once."
      : "Press Enter after pasting.";
  } else {
    document.getElementById("modal-where").innerHTML =
      "<strong>Paste this into your terminal</strong> (not inside Claude).";
    document.getElementById("modal-hint").textContent =
      "Press Enter, then restart Claude Code. Some connectors will ask you to sign in.";
  }

  lastFocus = document.activeElement;
  modal.hidden = false;
  document.getElementById("copy-again").focus();
}

function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  if (lastFocus) lastFocus.focus();
}

// Returns true if the text really reached the clipboard.
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers or pages opened as a local file.
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    box.remove();
    return ok;
  }
}

// --- Events ---
search.addEventListener("input", render);

tabs.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  tabs.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
  b.classList.add("active");
  activeType = b.dataset.type;
  render();
});

document.getElementById("clear").addEventListener("click", () => {
  search.value = "";
  tabs.querySelector('[data-type="all"]').click();
  search.focus();
});

const copyAgain = document.getElementById("copy-again");
copyAgain.addEventListener("click", async () => {
  const ok = await copy(currentCommand);
  copyAgain.textContent = ok ? "Copied ✓" : "Copy failed, select the text above";
  setTimeout(() => (copyAgain.textContent = "Copy again"), 1600);
});
document.getElementById("close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
  // Press "/" anywhere to jump to the search box.
  if (e.key === "/" && document.activeElement !== search && modal.hidden) {
    e.preventDefault();
    search.focus();
  }
});

updateTabCounts();
render();
