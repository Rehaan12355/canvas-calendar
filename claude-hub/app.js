const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const search = document.getElementById("search");
const tabs = document.getElementById("tabs");
const modal = document.getElementById("modal");

const TYPE_LABELS = { plugin: "Plugin", skill: "Skill", mcp: "Connector" };

let activeType = "all";
let currentCommand = "";

// Show the cards that match the search box and the chosen tab.
function render() {
  const q = search.value.trim().toLowerCase();
  const items = CATALOG.filter((item) => {
    const typeOk = activeType === "all" || item.type === activeType;
    const text = `${item.name} ${item.description} ${item.author}`.toLowerCase();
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
    card.querySelector(".btn").addEventListener("click", () => addToClaude(item));
    grid.appendChild(card);
  }
}

// Copy the install command(s) and show where to paste them.
async function addToClaude(item) {
  currentCommand = item.steps.join("\n");
  await copy(currentCommand);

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

  modal.hidden = false;
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for older browsers or pages opened as a local file.
    const box = document.createElement("textarea");
    box.value = text;
    document.body.appendChild(box);
    box.select();
    document.execCommand("copy");
    box.remove();
  }
}

// --- Events ---
search.addEventListener("input", render);

tabs.addEventListener("click", (e) => {
  if (e.target.tagName !== "BUTTON") return;
  tabs.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
  e.target.classList.add("active");
  activeType = e.target.dataset.type;
  render();
});

document.getElementById("copy-again").addEventListener("click", () => copy(currentCommand));
document.getElementById("close").addEventListener("click", () => (modal.hidden = true));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.hidden = true; });

render();
