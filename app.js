const inputEl = document.getElementById("inputText");
const outputEl = document.getElementById("outputText");
const smartCleanBtn = document.getElementById("smartCleanBtn");
const copyBtn = document.getElementById("copyBtn");
const undoBtn = document.getElementById("undoBtn");
const clearBtn = document.getElementById("clearBtn");
const statsEl = document.getElementById("stats");
const toastEl = document.getElementById("toast");

const fixSpacesToggle = document.getElementById("fixSpaces");
const removeBlankLinesToggle = document.getElementById("removeBlankLines");
const fixPunctuationToggle = document.getElementById("fixPunctuation");
const fixContractionsToggle = document.getElementById("fixContractions");

const upperBtn = document.getElementById("upperBtn");
const lowerBtn = document.getElementById("lowerBtn");
const sentenceBtn = document.getElementById("sentenceBtn");
const titleBtn = document.getElementById("titleBtn");

let historyStack = [];

const CONTRACTIONS = {
  im: "I'm",
  ive: "I've",
  id: "I'd",
  ill: "I'll",
  dont: "don't",
  cant: "can't",
  wont: "won't",
  didnt: "didn't",
  doesnt: "doesn't",
  isnt: "isn't",
  arent: "aren't",
  wasnt: "wasn't",
  werent: "weren't",
  hasnt: "hasn't",
  havent: "haven't",
  hadnt: "hadn't",
  shouldnt: "shouldn't",
  couldnt: "couldn't",
  wouldnt: "wouldn't",
  youre: "you're",
  youve: "you've",
  youll: "you'll",
  youd: "you'd",
  theyre: "they're",
  theyve: "they've",
  theyll: "they'll",
  weve: "we've",
  thats: "that's",
  whats: "what's",
  wheres: "where's",
  heres: "here's",
  theres: "there's",
  whos: "who's",
  lets: "let's"
};

const TYPOS = {
  teh: "the",
  recieve: "receive",
  seperate: "separate",
  definately: "definitely",
  occured: "occurred",
  untill: "until",
  wich: "which",
  adn: "and",
  taht: "that",
  thier: "their",
  freind: "friend",
  becuase: "because",
  bcz: "because"
};

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2000);
}

function saveHistory(text) {
  if (historyStack[historyStack.length - 1] !== text) {
    historyStack.push(text);
    if (historyStack.length > 30) historyStack.shift();
  }
}

function updateStats(text) {
  if (!statsEl) return;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;
  const lines = text ? text.split(/\r?\n/).length : 0;
  statsEl.textContent = `${words} words · ${chars} chars · ${lines} lines`;
}

function fixContractions(text) {
  return text.replace(/\b[a-z']+\b/gi, (match) => {
    const key = match.toLowerCase().replace(/'/g, "");
    const replacement = CONTRACTIONS[key];
    if (!replacement) return match;

    // Leave ALL-CAPS "IM" alone in case it means Instant Message
    if (match === match.toUpperCase() && key === "im") return match;

    if (match[0] === match[0].toUpperCase() && !replacement.startsWith("I'")) {
      return replacement[0].toUpperCase() + replacement.slice(1);
    }
    return replacement;
  });
}

function fixTypos(text) {
  return text.replace(/\b[a-z]+\b/gi, (match) => {
    const lower = match.toLowerCase();
    const fixed = TYPOS[lower];
    if (!fixed) return match;
    if (match === match.toUpperCase()) return fixed.toUpperCase();
    if (match[0] === match[0].toUpperCase()) {
      return fixed[0].toUpperCase() + fixed.slice(1);
    }
    return fixed;
  });
}

function fixStandaloneI(text) {
  return text.replace(/\bi\b/g, "I");
}

function fixPunctuation(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Collapse repeated punctuation like "!!!" or "??" or ",,"
    .replace(/([!?,;:])\1+/g, "$1")
    // Turn 2 dots into 1, keep 3 dots as ellipsis
    .replace(/(?<!\.)\.\.(?!\.)/g, ".")
    .replace(/\.{4,}/g, "...")
    // Remove spaces BEFORE punctuation
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    // Add a single space AFTER punctuation if followed by a letter (skips decimals & URLs)
    .replace(/([,.;:!?])([A-Za-z])/g, "$1 $2")
    // Clean up spacing inside parentheses
    .replace(/\([ \t]+/g, "(")
    .replace(/[ \t]+\)/g, ")");
}

function smartCleanText(raw) {
  if (!raw || !raw.trim()) return "";

  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n");

  const splitPattern =
    !removeBlankLinesToggle || removeBlankLinesToggle.checked
      ? /\n{2,}/
      : /\n{2,}/;

  let paragraphs = normalized
    .split(splitPattern)
    .map((p) => {
      let cleaned = p.replace(/\n/g, " ");
      if (!fixSpacesToggle || fixSpacesToggle.checked) {
        cleaned = cleaned.replace(/[ \t]+/g, " ");
      }
      return cleaned.trim();
    })
    .filter(Boolean);

  paragraphs = paragraphs.map((p) => {
    let text = p;

    text = fixTypos(text);

    if (!fixContractionsToggle || fixContractionsToggle.checked) {
      text = fixContractions(text);
    }

    text = fixStandaloneI(text);

    if (!fixPunctuationToggle || fixPunctuationToggle.checked) {
      text = fixPunctuation(text);
    }

    // Capitalize start of paragraph and after sentence-ending punctuation
    text = text.replace(/(^[a-z]|[.!?]\s+[a-z])/g, (ch) => ch.toUpperCase());

    // Add a period at the end if the paragraph has no ending punctuation
    if (!/[.!?:"')\]]$/.test(text)) {
      text += ".";
    }

    return text;
  });

  return paragraphs.join("\n\n");
}

function toSentenceCase(text) {
  return text
    .toLowerCase()
    .replace(/(^\s*[a-z]|[.!?]\s+[a-z]|\n\s*[a-z])/g, (ch) => ch.toUpperCase())
    .replace(/\bi\b/g, "I")
    .replace(/\bi'([a-z]+)\b/gi, (_, rest) => `I'${rest.toLowerCase()}`);
}

function toTitleCase(text) {
  return text
    .toLowerCase()
    .replace(/\b([a-z])([a-z']*)/g, (_, first, rest) => first.toUpperCase() + rest);
}

function applyTransform(fn, message) {
  const source = (outputEl && outputEl.value) || (inputEl && inputEl.value) || "";
  if (!source.trim()) return;
  saveHistory(source);
  const next = fn(source);
  if (outputEl) outputEl.value = next;
  else if (inputEl) inputEl.value = next;
  updateStats(next);
  showToast(message);
}

smartCleanBtn?.addEventListener("click", () => {
  const source = inputEl ? inputEl.value : "";
  if (!source.trim()) {
    showToast("Paste some text first");
    return;
  }
  saveHistory(outputEl ? outputEl.value : source);
  const cleaned = smartCleanText(source);
  if (outputEl) outputEl.value = cleaned;
  else if (inputEl) inputEl.value = cleaned;
  updateStats(cleaned);
  showToast("Text cleaned");
});

upperBtn?.addEventListener("click", () =>
  applyTransform((t) => t.toUpperCase(), "Converted to UPPERCASE")
);
lowerBtn?.addEventListener("click", () =>
  applyTransform((t) => t.toLowerCase(), "Converted to lowercase")
);
sentenceBtn?.addEventListener("click", () =>
  applyTransform(toSentenceCase, "Converted to Sentence case")
);
titleBtn?.addEventListener("click", () =>
  applyTransform(toTitleCase, "Converted to Title Case")
);

undoBtn?.addEventListener("click", () => {
  if (!historyStack.length) {
    showToast("Nothing to undo");
    return;
  }
  const prev = historyStack.pop();
  if (outputEl) outputEl.value = prev;
  else if (inputEl) inputEl.value = prev;
  updateStats(prev);
  showToast("Undone");
});

clearBtn?.addEventListener("click", () => {
  const current = outputEl ? outputEl.value : inputEl?.value || "";
  if (current) saveHistory(current);
  if (inputEl) inputEl.value = "";
  if (outputEl) outputEl.value = "";
  updateStats("");
  showToast("Cleared");
});

copyBtn?.addEventListener("click", async () => {
  const text = (outputEl && outputEl.value) || (inputEl && inputEl.value) || "";
  if (!text) {
    showToast("Nothing to copy");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard");
  } catch {
    showToast("Copy failed");
  }
});

inputEl?.addEventListener("input", () => updateStats(inputEl.value));
updateStats(inputEl?.value || "");