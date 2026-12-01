(() => {
  const state = {
    topic: "months",
    exercise: null,
    queue: [],
    index: 0,
    correct: 0,
    answered: false,
    scramblePicks: [],
  };

  const els = {
    cards: document.getElementById("exercise-cards"),
    studyList: document.getElementById("study-list"),
    readAllBtn: document.getElementById("read-all-btn"),
    topicTitle: document.getElementById("topic-title"),
    topicDesc: document.getElementById("topic-desc"),
    picker: document.querySelector(".exercise-picker"),
    workspace: document.getElementById("workspace"),
    results: document.getElementById("results"),
    exerciseTitle: document.getElementById("exercise-title"),
    exerciseHelp: document.getElementById("exercise-help"),
    promptLabel: document.getElementById("prompt-label"),
    promptMain: document.getElementById("prompt-main"),
    promptHint: document.getElementById("prompt-hint"),
    answerArea: document.getElementById("answer-area"),
    feedback: document.getElementById("feedback"),
    progressFill: document.getElementById("progress-fill"),
    progressCurrent: document.getElementById("progress-current"),
    progressTotal: document.getElementById("progress-total"),
    checkBtn: document.getElementById("check-btn"),
    nextBtn: document.getElementById("next-btn"),
    hintBtn: document.getElementById("hint-btn"),
    skipBtn: document.getElementById("skip-btn"),
    backBtn: document.getElementById("back-btn"),
    retryBtn: document.getElementById("retry-btn"),
    homeBtn: document.getElementById("home-btn"),
    scoreCorrect: document.getElementById("score-correct"),
    scoreTotal: document.getElementById("score-total"),
    scoreMessage: document.getElementById("score-message"),
  };

  let readAllToken = 0;

  const MODE_LABELS = {
    gaps: "Con letras",
    memory: "Sin letras",
    scramble: "Ordenar",
    sequence: "Secuencia",
    listen: "Escuchar",
  };

  function normalize(str) {
    return str
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function displayPrompt(item) {
    if (state.topic === "numbers") {
      return `${item.es}`;
    }
    return `${item.emoji} ${item.es}`;
  }

  function spanishLabel(item) {
    if (state.topic === "numbers") {
      return item.label ? `${item.es} — ${item.label}` : item.es;
    }
    return item.es;
  }

  function speakFrench(text, { onStart, onEnd } = {}) {
    if (!window.speechSynthesis) {
      if (onEnd) onEnd();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "fr-FR";
    utter.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const fr = voices.find((v) => v.lang.toLowerCase().startsWith("fr"));
    if (fr) utter.voice = fr;
    if (onStart) utter.onstart = onStart;
    if (onEnd) utter.onend = onEnd;
    utter.onerror = () => {
      if (onEnd) onEnd();
    };
    window.speechSynthesis.speak(utter);
  }

  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {};
  }

  function clearSpeakingHighlight() {
    els.studyList.querySelectorAll(".study-item.is-speaking").forEach((el) => {
      el.classList.remove("is-speaking");
    });
  }

  function stopReadingAll() {
    readAllToken += 1;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    clearSpeakingHighlight();
    els.readAllBtn.textContent = "🔊 Leer todos";
    els.readAllBtn.disabled = false;
  }

  function renderStudyList() {
    const topic = TOPICS[state.topic];
    stopReadingAll();
    els.studyList.innerHTML = "";

    topic.items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "study-item";
      li.dataset.index = String(index);

      const emoji = document.createElement("span");
      emoji.className = "study-emoji";
      emoji.textContent = item.emoji || "•";
      emoji.setAttribute("aria-hidden", "true");

      const texts = document.createElement("div");
      texts.className = "study-texts";
      texts.innerHTML = `
        <p class="study-es">${spanishLabel(item)}</p>
        <p class="study-fr">${item.fr}</p>
      `;

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "study-speak";
      speakBtn.setAttribute("aria-label", `Escuchar ${item.fr}`);
      speakBtn.textContent = "🔊";
      speakBtn.addEventListener("click", () => {
        stopReadingAll();
        clearSpeakingHighlight();
        li.classList.add("is-speaking");
        speakFrench(item.fr, {
          onEnd: () => li.classList.remove("is-speaking"),
        });
      });

      li.append(emoji, texts, speakBtn);
      els.studyList.appendChild(li);
    });
  }

  function readAllWords() {
    const items = TOPICS[state.topic].items;
    if (!items.length) return;

    const token = ++readAllToken;
    els.readAllBtn.textContent = "⏹ Detener";
    let i = 0;

    const playNext = () => {
      if (token !== readAllToken) return;
      if (i >= items.length) {
        els.readAllBtn.textContent = "🔊 Leer todos";
        clearSpeakingHighlight();
        return;
      }

      const item = items[i];
      const row = els.studyList.querySelector(`.study-item[data-index="${i}"]`);
      clearSpeakingHighlight();
      if (row) {
        row.classList.add("is-speaking");
        row.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }

      speakFrench(item.fr, {
        onEnd: () => {
          if (token !== readAllToken) return;
          i += 1;
          setTimeout(playNext, 280);
        },
      });
    };

    playNext();
  }

  function renderPicker() {
    const topic = TOPICS[state.topic];
    els.topicTitle.textContent = topic.title;
    els.topicDesc.textContent = "Primero léelos; después practica escribiéndolos.";
    renderStudyList();
    els.cards.innerHTML = "";

    topic.exercises.forEach((ex) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ex-card";
      btn.innerHTML = `
        <span class="mode-pill">${MODE_LABELS[ex.mode] || "Práctica"}</span>
        <h3>${ex.name}</h3>
        <p>${ex.blurb}</p>
      `;
      btn.addEventListener("click", () => startExercise(ex));
      els.cards.appendChild(btn);
    });
  }

  function buildQueue(exercise) {
    const topic = TOPICS[state.topic];
    const items = topic.items;

    if (exercise.mode === "sequence") {
      return items.map((item, i) => ({
        ...item,
        sequenceIndex: i + 1,
        sequenceTotal: items.length,
      }));
    }

    return shuffle(items);
  }

  function startExercise(exercise) {
    stopReadingAll();
    state.exercise = exercise;
    state.queue = buildQueue(exercise);
    state.index = 0;
    state.correct = 0;
    state.answered = false;

    els.picker.classList.add("hidden");
    els.results.classList.add("hidden");
    els.workspace.classList.remove("hidden");
    els.exerciseTitle.textContent = exercise.name;
    els.exerciseHelp.textContent = exercise.help;
    els.progressTotal.textContent = String(state.queue.length);

    showQuestion();
  }

  function currentItem() {
    return state.queue[state.index];
  }

  function updateProgress() {
    const total = state.queue.length;
    const current = Math.min(state.index + 1, total);
    els.progressCurrent.textContent = String(current);
    els.progressFill.style.width = `${(state.index / total) * 100}%`;
  }

  function showQuestion() {
    const item = currentItem();
    const mode = state.exercise.mode;
    state.answered = false;
    state.scramblePicks = [];
    els.feedback.textContent = "";
    els.feedback.className = "feedback";
    els.promptHint.textContent = "";
    els.checkBtn.classList.remove("hidden");
    els.nextBtn.classList.add("hidden");
    els.hintBtn.disabled = false;
    els.skipBtn.disabled = false;
    els.checkBtn.disabled = false;
    updateProgress();

    if (mode === "sequence") {
      els.promptLabel.textContent = "Día de la semana";
      els.promptMain.textContent = `Día ${item.sequenceIndex} de ${item.sequenceTotal}`;
    } else if (mode === "listen") {
      els.promptLabel.textContent = "Escucha y escribe";
      els.promptMain.textContent = "🔊 ¿Qué número oyes?";
    } else if (mode === "gaps" || mode === "scramble") {
      els.promptLabel.textContent = state.topic === "numbers" ? "Número" : "En español";
      els.promptMain.textContent = displayPrompt(item);
    } else {
      els.promptLabel.textContent = state.topic === "numbers" ? "Escribe en letras" : "En español";
      els.promptMain.textContent = displayPrompt(item);
    }

    els.answerArea.innerHTML = "";

    if (mode === "gaps") {
      renderGaps(item.fr);
    } else if (mode === "scramble") {
      renderScramble(item.fr);
    } else if (mode === "listen") {
      renderListen(item);
    } else {
      renderTextInput();
    }
  }

  function gapMask(word) {
    const chars = [...word];
    const letterIdx = chars
      .map((ch, i) => (/[a-zàâäéèêëïîôùûüç]/i.test(ch) ? i : null))
      .filter((i) => i !== null);

    const keepCount = Math.max(1, Math.floor(letterIdx.length * 0.4));
    const keep = new Set(shuffle(letterIdx).slice(0, keepCount));

    // Always keep first letter as a gentle anchor for beginners
    if (letterIdx.length) keep.add(letterIdx[0]);

    return chars.map((ch, i) => {
      if (ch === "-") return { type: "hyphen", ch };
      if (keep.has(i)) return { type: "fixed", ch };
      if (/[a-zàâäéèêëïîôùûüç]/i.test(ch)) return { type: "slot", ch };
      return { type: "fixed", ch };
    });
  }

  function renderGaps(word) {
    const mask = gapMask(word);
    const wrap = document.createElement("div");
    wrap.className = "letter-slots";
    wrap.dataset.answer = word;

    mask.forEach((cell, idx) => {
      if (cell.type === "hyphen") {
        const span = document.createElement("span");
        span.className = "slot hyphen";
        span.textContent = "-";
        wrap.appendChild(span);
        return;
      }
      if (cell.type === "fixed") {
        const span = document.createElement("span");
        span.className = "slot fixed";
        span.textContent = cell.ch;
        wrap.appendChild(span);
        return;
      }
      const input = document.createElement("input");
      input.className = "slot";
      input.maxLength = 1;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.dataset.expected = cell.ch;
      input.dataset.idx = String(idx);
      input.addEventListener("input", (e) => {
        e.target.value = e.target.value.slice(-1);
        const next = e.target.nextElementSibling;
        if (e.target.value && next) {
          let n = next;
          while (n && (n.tagName !== "INPUT" || n.disabled)) n = n.nextElementSibling;
          if (n) n.focus();
        }
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !e.target.value) {
          let prev = e.target.previousElementSibling;
          while (prev && prev.tagName !== "INPUT") prev = prev.previousElementSibling;
          if (prev) {
            prev.focus();
            prev.value = "";
            e.preventDefault();
          }
        }
        if (e.key === "Enter") checkAnswer();
      });
      wrap.appendChild(input);
    });

    els.answerArea.appendChild(wrap);
    const first = wrap.querySelector("input.slot");
    if (first) first.focus();
  }

  function renderTextInput() {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "text-input";
    input.placeholder = "escribe aquí…";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        if (state.answered) goNext();
        else checkAnswer();
      }
    });
    els.answerArea.appendChild(input);
    input.focus();
  }

  function renderScramble(word) {
    const letters = shuffle([...word.replace(/-/g, "")]);
    const built = document.createElement("div");
    built.className = "scramble-built";
    built.id = "scramble-built";

    const bank = document.createElement("div");
    bank.className = "scramble-bank";
    bank.id = "scramble-bank";

    letters.forEach((letter, i) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.textContent = letter;
      tile.dataset.letter = letter;
      tile.dataset.id = String(i);
      tile.addEventListener("click", () => pickTile(tile));
      bank.appendChild(tile);
    });

    els.answerArea.appendChild(built);
    els.answerArea.appendChild(bank);
  }

  function pickTile(tile) {
    if (state.answered || tile.classList.contains("used")) return;
    tile.classList.add("used");
    state.scramblePicks.push(tile.dataset.id);

    const built = document.getElementById("scramble-built");
    const clone = document.createElement("button");
    clone.type = "button";
    clone.className = "tile in-build";
    clone.textContent = tile.dataset.letter;
    clone.dataset.id = tile.dataset.id;
    clone.addEventListener("click", () => unpickTile(clone));
    built.appendChild(clone);
  }

  function unpickTile(clone) {
    if (state.answered) return;
    const id = clone.dataset.id;
    state.scramblePicks = state.scramblePicks.filter((x) => x !== id);
    clone.remove();
    const bankTile = document.querySelector(`#scramble-bank .tile[data-id="${id}"]`);
    if (bankTile) bankTile.classList.remove("used");
  }

  function renderListen(item) {
    const row = document.createElement("div");
    row.className = "listen-row";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "speak-btn";
    btn.setAttribute("aria-label", "Escuchar");
    btn.textContent = "🔊";
    btn.addEventListener("click", () => speakFrench(item.fr));
    row.appendChild(btn);
    els.answerArea.appendChild(row);
    renderTextInput();
    // Auto-play once after a short delay
    setTimeout(() => speakFrench(item.fr), 350);
  }

  function getUserAnswer() {
    const mode = state.exercise.mode;
    if (mode === "gaps") {
      const wrap = els.answerArea.querySelector(".letter-slots");
      let out = "";
      wrap.childNodes.forEach((node) => {
        if (node.classList?.contains("hyphen")) out += "-";
        else if (node.classList?.contains("fixed")) out += node.textContent;
        else if (node.tagName === "INPUT") out += node.value || "";
      });
      return out;
    }
    if (mode === "scramble") {
      const built = document.getElementById("scramble-built");
      return [...built.querySelectorAll(".tile")].map((t) => t.textContent).join("");
    }
    const input = els.answerArea.querySelector(".text-input");
    return input ? input.value : "";
  }

  function expectedAnswer() {
    return currentItem().fr;
  }

  function checkAnswer() {
    if (state.answered) return;
    const user = getUserAnswer();
    if (!user.trim()) {
      els.feedback.textContent = "Escribe una respuesta primero.";
      els.feedback.className = "feedback bad";
      return;
    }

    const ok = normalize(user) === normalize(expectedAnswer());
    state.answered = true;
    els.hintBtn.disabled = true;
    els.skipBtn.disabled = true;
    els.checkBtn.classList.add("hidden");
    els.nextBtn.classList.remove("hidden");

    if (ok) {
      state.correct += 1;
      els.feedback.textContent = "✓ Correcto — très bien !";
      els.feedback.className = "feedback ok";
    } else {
      els.feedback.textContent = `✗ Casi… La respuesta es « ${expectedAnswer()} »`;
      els.feedback.className = "feedback bad";
    }

    const total = state.queue.length;
    els.progressFill.style.width = `${((state.index + 1) / total) * 100}%`;
  }

  function showHint() {
    const word = expectedAnswer();
    const mode = state.exercise.mode;
    if (mode === "gaps") {
      els.promptHint.textContent = `Empieza por « ${word[0]}… » · ${word.length} letras`;
      return;
    }
    if (mode === "scramble") {
      els.promptHint.textContent = `Empieza por « ${word.slice(0, 2)}… »`;
      return;
    }
    if (mode === "listen") {
      els.promptHint.textContent = `Tiene ${word.replace(/-/g, "").length} letras`;
      speakFrench(word);
      return;
    }
    const item = currentItem();
    if (state.topic === "numbers" && item.label) {
      els.promptHint.textContent = `En español: ${item.label} · Empieza por « ${word[0]} »`;
    } else {
      els.promptHint.textContent = `Empieza por « ${word.slice(0, Math.min(2, word.length))}… » · ${word.length} letras`;
    }
  }

  function goNext() {
    if (state.index >= state.queue.length - 1) {
      showResults();
      return;
    }
    state.index += 1;
    showQuestion();
  }

  function skipQuestion() {
    if (state.answered) return;
    state.answered = true;
    els.feedback.textContent = `Respuesta: « ${expectedAnswer()} »`;
    els.feedback.className = "feedback";
    els.hintBtn.disabled = true;
    els.skipBtn.disabled = true;
    els.checkBtn.classList.add("hidden");
    els.nextBtn.classList.remove("hidden");
  }

  function showResults() {
    els.workspace.classList.add("hidden");
    els.results.classList.remove("hidden");
    const total = state.queue.length;
    els.scoreCorrect.textContent = String(state.correct);
    els.scoreTotal.textContent = String(total);
    const ratio = state.correct / total;
    if (ratio === 1) els.scoreMessage.textContent = "Parfait ! Lo tienes dominado.";
    else if (ratio >= 0.7) els.scoreMessage.textContent = "Très bien — sigue practicando un poco más.";
    else els.scoreMessage.textContent = "Bon début. Repite el ejercicio para fijar la escritura.";
  }

  function goHome() {
    stopReadingAll();
    els.workspace.classList.add("hidden");
    els.results.classList.add("hidden");
    els.picker.classList.remove("hidden");
    renderPicker();
  }

  document.querySelectorAll(".topic-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".topic-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.topic = btn.dataset.topic;
      goHome();
    });
  });

  els.readAllBtn.addEventListener("click", () => {
    if (els.readAllBtn.textContent.includes("Detener")) {
      stopReadingAll();
      return;
    }
    readAllWords();
  });

  els.checkBtn.addEventListener("click", checkAnswer);
  els.nextBtn.addEventListener("click", goNext);
  els.hintBtn.addEventListener("click", showHint);
  els.skipBtn.addEventListener("click", skipQuestion);
  els.backBtn.addEventListener("click", goHome);
  els.homeBtn.addEventListener("click", goHome);
  els.retryBtn.addEventListener("click", () => startExercise(state.exercise));

  renderPicker();
})();
