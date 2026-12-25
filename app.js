const input = document.getElementById("text-input");
const wordCountEl = document.getElementById("word-count");
const charCountEl = document.getElementById("char-count");
const readTimeEl = document.getElementById("read-time");
const undoBtn = document.getElementById("undo-btn");
const clearBtn = document.getElementById("clear-btn");
const copyBtn = document.getElementById("copy-btn");
const toastEl = document.getElementById("toast");

let lastSnapshot = null;
let toastTimer = null;

const COMMON_TYPOS = [
  [/\bwayy+\b/gi, "way"],
  [/\bspaa+ces\b/gi, "spaces"],
  [/\bwo+rds\b/gi, "words"],
  [/\bteh\b/gi, "the"],
  [/\brecieve\b/gi, "receive"],
  [/\bseperate\b/gi, "separate"],
  [/\bdefinitly\b/gi, "definitely"],
  [/\bclinet\b/gi, "client"],
];

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
}

function updateStats() {
  const text = input.value;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;
  const mins = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  wordCountEl.textContent = `${words} ${words === 1 ? "word" : "words"}`;
  charCountEl.textContent = `${chars} ${chars === 1 ? "char" : "chars"}`;
  readTimeEl.textContent = `${mins} min read`;
}

function removeExtraSpaces(raw) {
  return raw
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n");
}

function removeBlankLines(raw) {
  return raw.replace(/\n{2,}/g, "\n").trim();
}

function toSentenceCase(raw) {
  return raw
    .toLowerCase()
    .replace(/(^\s*[a-z]|(?:[.!?]\s+|\n+)[a-z])/g, (match) => match.toUpperCase())
    .replace(/\bi\b/g, "I");
}

function polishText(raw) {
  let text = raw
    .replace(/\.{2,}/g, ".")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/([.!?])([A-Za-z])/g, "$1 $2");

  for (const [pattern, replacement] of COMMON_TYPOS) {
    text = text.replace(pattern, replacement);
  }

  return text;
}

function applyTransform(action) {
  if (!input.value) return;

  lastSnapshot = input.value;
  undoBtn.disabled = false;

  let text = input.value;

  switch (action) {
    case "smart":
      text = toSentenceCase(polishText(removeBlankLines(removeExtraSpaces(text))));
      showToast("Smart Clean applied");
      break;
    case "spaces":
      text = removeExtraSpaces(text);
      showToast("Extra spaces removed");
      break;
    case "lines":
      text = removeBlankLines(text);
      showToast("Blank lines removed");
      break;
    case "sentence":
      text = toSentenceCase(text);
      showToast("Converted to Sentence case");
      break;
    case "title":
      text = text
        .toLowerCase()
        .replace(/\b[a-z]/g, (m) => m.toUpperCase());
      showToast("Converted to Title Case");
      break;
    case "upper":
      text = text.toUpperCase();
      showToast("Converted to UPPERCASE");
      break;
    case "lower":
      text = text.toLowerCase();
      showToast("Converted to lowercase");
      break;
    case "polish":
      text = polishText(text);
      showToast("Polished punctuation & common typos");
      break;
    default:
      return;
  }

  input.value = text;
  updateStats();
}

document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => applyTransform(btn.dataset.action));
});

undoBtn.addEventListener("click", () => {
  if (lastSnapshot === null) return;
  input.value = lastSnapshot;
  lastSnapshot = null;
  undoBtn.disabled = true;
  updateStats();
  showToast("Undid last change");
});

clearBtn.addEventListener("click", () => {
  if (!input.value) return;
  lastSnapshot = input.value;
  undoBtn.disabled = false;
  input.value = "";
  updateStats();
  showToast("Cleared");
});

copyBtn.addEventListener("click", async () => {
  if (!input.value) return;
  try {
    await navigator.clipboard.writeText(input.value);
    showToast("Copied to clipboard!");
  } catch {
    input.select();
    document.execCommand("copy");
    showToast("Copied to clipboard!");
  }
});

input.addEventListener("input", updateStats);
updateStats();