(() => {
  const pick = (ids, selector) => {
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) return el;
    }
    return selector ? document.querySelector(selector) : null;
  };

  const inputEl = pick(["inputText", "input", "sourceText"], "textarea");
  const textareas = Array.from(document.querySelectorAll("textarea"));
  const outputEl =
    pick(["outputText", "output", "resultText"]) ||
    (textareas.length > 1 ? textareas[1] : inputEl);

  const smartCleanBtn =
    pick(["smartCleanBtn", "cleanBtn", "smartClean"]) ||
    Array.from(document.querySelectorAll("button")).find((b) =>
      /smart clean|clean/i.test(b.textContent || "")
    );

  const copyBtn = pick(["copyBtn", "copyText"]);
  const undoBtn = pick(["undoBtn", "undo"]);
  const clearBtn = pick(["clearBtn", "clear"]);
  const statsEl = pick(["stats", "statsText"]);
  const toastEl = pick(["toast"]);

  const fixSpacesToggle = pick(["fixSpaces", "spacesToggle"]);
  const removeBlankLinesToggle = pick(["removeBlankLines", "blankLinesToggle"]);
  const fixPunctuationToggle = pick(["fixPunctuation", "punctuationToggle"]);
  const fixContractionsToggle = pick(["fixContractions", "contractionsToggle"]);

  const upperBtn = pick(["upperBtn"]);
  const lowerBtn = pick(["lowerBtn"]);
  const sentenceBtn = pick(["sentenceBtn"]);
  const titleBtn = pick(["titleBtn"]);

  if (!inputEl || !smartCleanBtn) {
    console.error("Text Clean-Up: missing input textarea or Smart Clean button.", {
      inputEl,
      smartCleanBtn
    });
    return;
  }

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
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2000);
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
    const lines = text ? text.split(/\r?\n/).length : 0;
    statsEl.textContent = `${words} words · ${text.length} chars · ${lines} lines`;
  }

  function fixContractions(text) {
    return text.replace(/\b[a-z']+\b/gi, (match) => {
      const key = match.toLowerCase().replace(/'/g, "");
      const replacement = CONTRACTIONS[key];
      if (!replacement) return match;
      if (match === match.toUpperCase() && key === "im") return match;
      if (match[0] === match[0].toUpperCase() && !replacement.startsWith("I'")) {
        return replacement[0].toUpperCase() + replacement.slice(1);
      }
      return replacement;
    });
  }

  function fixTypos(text) {
    return text.replace(/\b[a-z]+\b/gi, (match) => {
      const fixed = TYPOS[match.toLowerCase()];
      if (!fixed) return match;
      if (match === match.toUpperCase()) return fixed.toUpperCase();
      if (match[0] === match[0].toUpperCase()) {
        return fixed[0].toUpperCase() + fixed.slice(1);
      }
      return fixed;
    });
  }

  function fixPunctuation(text) {
    return text
      .replace(/\r\n/g, "\n")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/([!?,;:])\1+/g, "$1")
      .replace(/(?<!\.)\.\.(?!\.)/g, ".")
      .replace(/\.{4,}/g, "...")
      // Convert dot-separated times like "3.50pm" or "12.05 am" to "3:50pm"
      .replace(/\b(\d{1,2})\.([0-5]\d)(?=\s*(?:am|pm)\b)/gi, "$1:$2")
      .replace(/[ \t]+([,.;:!?])/g, "$1")
      .replace(/([,.;:!?])([A-Za-z])/g, "$1 $2")
      .replace(/\([ \t]+/g, "(")
      .replace(/[ \t]+\)/g, ")");
  }

  function smartCleanText(raw) {
    if (!raw || !raw.trim()) return "";

    const normalized = raw
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n");

    const paragraphs = normalized
      .split(/\n{2,}/)
      .map((p) => {
        let text = p.replace(/\n/g, " ");
        if (!fixSpacesToggle || fixSpacesToggle.checked) {
          text = text.replace(/[ \t]+/g, " ");
        }
        text = text.trim();
        if (!text) return "";

        text = fixTypos(text);
        if (!fixContractionsToggle || fixContractionsToggle.checked) {
          text = fixContractions(text);
        }
        text = text.replace(/\bi\b/g, "I");
        if (!fixPunctuationToggle || fixPunctuationToggle.checked) {
          text = fixPunctuation(text);
        }
        text = text.replace(/(^[a-z]|[.!?]\s+[a-z])/g, (ch) => ch.toUpperCase());
        if (!/[.!?:"')\]]$/.test(text)) {
          text += ".";
        }
        return text;
      })
      .filter(Boolean);

    const sep =
      removeBlankLinesToggle && !removeBlankLinesToggle.checked ? "\n" : "\n\n";
    return paragraphs.join(sep);
  }

  function writeOutput(val) {
    if (outputEl) outputEl.value = val;
    if (outputEl === inputEl) inputEl.value = val;
    updateStats(val);
  }

  function readCurrent() {
    return (outputEl && outputEl.value) || inputEl.value || "";
  }

  smartCleanBtn.addEventListener("click", () => {
    const raw = inputEl.value || "";
    if (!raw.trim()) {
      showToast("Paste some text first");
      return;
    }
    saveHistory(readCurrent());
    const cleaned = smartCleanText(raw);
    writeOutput(cleaned);
    showToast("Text cleaned");
  });

  upperBtn?.addEventListener("click", () => {
    const cur = readCurrent();
    if (!cur.trim()) return;
    saveHistory(cur);
    writeOutput(cur.toUpperCase());
  });

  lowerBtn?.addEventListener("click", () => {
    const cur = readCurrent();
    if (!cur.trim()) return;
    saveHistory(cur);
    writeOutput(cur.toLowerCase());
  });

  sentenceBtn?.addEventListener("click", () => {
    const cur = readCurrent();
    if (!cur.trim()) return;
    saveHistory(cur);
    writeOutput(
      cur
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z]|\n\s*[a-z])/g, (ch) => ch.toUpperCase())
        .replace(/\bi\b/g, "I")
    );
  });

  titleBtn?.addEventListener("click", () => {
    const cur = readCurrent();
    if (!cur.trim()) return;
    saveHistory(cur);
    writeOutput(
      cur
        .toLowerCase()
        .replace(/\b([a-z])([a-z']*)/g, (_, f, r) => f.toUpperCase() + r)
    );
  });

  undoBtn?.addEventListener("click", () => {
    if (!historyStack.length) return showToast("Nothing to undo");
    writeOutput(historyStack.pop());
  });

  clearBtn?.addEventListener("click", () => {
    saveHistory(readCurrent());
    inputEl.value = "";
    if (outputEl && outputEl !== inputEl) outputEl.value = "";
    updateStats("");
  });

  copyBtn?.addEventListener("click", async () => {
    const text = readCurrent();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied");
    } catch {
      showToast("Copy failed");
    }
  });

  window.smartCleanText = smartCleanText;
  inputEl.addEventListener("input", () => updateStats(inputEl.value));
  updateStats(inputEl.value || "");
})();