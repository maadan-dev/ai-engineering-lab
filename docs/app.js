(() => {
  const CURRICULUM = window.AI_LAB_CURRICULUM || [];
  const CONFIG = window.AI_LAB_CONFIG || {
    repoUrl: "https://github.com/maadan-dev/ai-engineering-lab",
    storageKey: "ai_engineering_lab_progress_v1"
  };
  const THEME_KEY = "ai_engineering_lab_theme_v1";

  // Flatten steps with module reference & 1-based global index
  const ALL_STEPS = [];
  CURRICULUM.forEach((mod) => {
    mod.steps.forEach((step) => {
      ALL_STEPS.push({
        ...step,
        moduleId: mod.id,
        moduleNumber: mod.number,
        moduleTitle: mod.title,
        phase: mod.phase,
        globalIndex: ALL_STEPS.length + 1
      });
    });
  });

  // State
  const defaultState = () => ({
    completed: {},       // { stepId: ISOString }
    checklists: {},      // { stepId: { idx: true } }
    notes: {}            // { stepId: string }
  });

  let state = loadState();
  let activeFilter = "all";
  let searchQuery = "";
  let openModules = new Set();
  let activeModalStepId = null;
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        checklists: parsed.checklists && typeof parsed.checklists === "object" ? parsed.checklists : {},
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {}
      };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
    } catch {
      showToast("Could not save to browser storage.");
    }
  }

  function isDone(stepId) {
    return Boolean(state.completed[stepId]);
  }

  function getNextStep() {
    return ALL_STEPS.find((s) => !isDone(s.id)) || null;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function platformBadgeHtml(step) {
    const cls = `badge badge-${step.platformKey || "hf-llm"}`;
    return `<span class="${cls}">${escapeHtml(step.platform)}</span>`;
  }

  function certBadgeHtml(step) {
    if (step.cert === "hf-agents") {
      return `<span class="badge badge-cert">HF Agents Cert</span>`;
    }
    if (step.cert === "hf-llm") {
      return `<span class="badge badge-cert">HF LLM Cert</span>`;
    }
    return "";
  }

  // Initialize active module open by default
  function ensureActiveModuleOpen() {
    const next = getNextStep();
    if (next) {
      openModules.add(next.moduleId);
    } else if (CURRICULUM.length) {
      openModules.add(CURRICULUM[CURRICULUM.length - 1].id);
    }
  }

  // Render stats dashboard
  function renderStats() {
    const total = ALL_STEPS.length;
    const doneCount = ALL_STEPS.filter((s) => isDone(s.id)).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    document.getElementById("overallCount").textContent = `${doneCount} / ${total} steps`;
    document.getElementById("overallPct").textContent = `${pct}%`;
    document.getElementById("overallBar").style.width = `${pct}%`;
    document.getElementById("overallBarWrap").setAttribute("aria-valuenow", String(pct));
    document.getElementById("remainingLabel").textContent =
      doneCount === total ? "All done!" : `${total - doneCount} left`;

    // HF Agents Cert
    const agentsSteps = ALL_STEPS.filter((s) => s.cert === "hf-agents");
    const agentsDone = agentsSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("agentsCertVal").textContent = `${agentsDone}/${agentsSteps.length}`;
    document.getElementById("agentsCertBar").style.width =
      `${agentsSteps.length ? Math.round((agentsDone / agentsSteps.length) * 100) : 0}%`;

    // HF LLM Cert
    const llmSteps = ALL_STEPS.filter((s) => s.cert === "hf-llm");
    const llmDone = llmSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("llmCertVal").textContent = `${llmDone}/${llmSteps.length}`;
    document.getElementById("llmCertBar").style.width =
      `${llmSteps.length ? Math.round((llmDone / llmSteps.length) * 100) : 0}%`;

    // Hands-On Labs
    const labSteps = ALL_STEPS.filter((s) => s.type === "build");
    const labDone = labSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("labsVal").textContent = `${labDone}/${labSteps.length}`;
    document.getElementById("labsBar").style.width =
      `${labSteps.length ? Math.round((labDone / labSteps.length) * 100) : 0}%`;
  }

  // Render Next Up Hero Card
  function renderHero() {
    const hero = document.getElementById("nextUpCard");
    const next = getNextStep();

    if (!next) {
      hero.innerHTML = `
        <div class="hero-eyebrow-row">
          <span class="next-tag">TRACK COMPLETE</span>
          <span class="hero-step-meta">35 / 35 steps finished</span>
        </div>
        <h2 class="hero-title">You Completed the Entire AI Engineering Lab!</h2>
        <p class="hero-intro">
          Every foundation, agent loop, hybrid RAG benchmark, PyTorch experiment, mini-GPT Transformer, LoRA fine-tune, and both Hugging Face Certificates are checked off. Keep reviewing your Gate Flashcards and shipping real projects!
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${escapeHtml(CONFIG.repoUrl)}" target="_blank" rel="noopener noreferrer">Open Your GitHub Portfolio ↗</a>
          <button class="btn btn-secondary" type="button" id="heroReviewBtn">Review Step 1.1</button>
        </div>
      `;
      document.getElementById("heroReviewBtn")?.addEventListener("click", () => {
        if (ALL_STEPS[0]) openStepModal(ALL_STEPS[0].id);
      });
      return;
    }

    const isBuild = next.type === "build";
    const primaryActionHtml = isBuild
      ? `<button class="btn btn-primary" type="button" id="heroOpenSpecBtn">Open Build Spec &amp; Checklist →</button>`
      : `<a class="btn btn-primary" href="${escapeHtml(next.primaryLink.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(next.primaryLink.label)} ↗</a>`;

    const extraLinksHtml = (next.extraLinks && next.extraLinks.length) || (isBuild && next.primaryLink)
      ? `<div class="hero-extras">
          ${isBuild && next.primaryLink ? `<a class="extra-chip" href="${escapeHtml(next.primaryLink.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(next.primaryLink.label)} ↗</a>` : ""}
          ${(next.extraLinks || []).map((l) => `<a class="extra-chip" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>`).join("")}
        </div>`
      : "";

    hero.innerHTML = `
      <div class="hero-eyebrow-row">
        <span class="next-tag">NEXT UP → STEP ${next.globalIndex} OF ${ALL_STEPS.length}</span>
        <span class="hero-step-meta">Module ${next.moduleNumber}: ${escapeHtml(next.moduleTitle)}</span>
      </div>
      <div class="badge-row">
        ${platformBadgeHtml(next)}
        ${certBadgeHtml(next)}
        <span class="badge badge-time">${escapeHtml(next.duration)}</span>
      </div>
      <h2 class="hero-title">${escapeHtml(next.code)} · ${escapeHtml(next.title)}</h2>
      <p class="hero-intro">${escapeHtml(next.intro)}</p>
      <div class="focus-box">
        <div class="focus-title">${isBuild ? "Build Focus" : "What to Focus On"}</div>
        <ul class="focus-list">
          ${next.focusPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
        </ul>
      </div>
      <div class="hero-actions">
        ${primaryActionHtml}
        <button class="btn btn-success" type="button" id="heroMarkDoneBtn">✓ Mark Done &amp; Next</button>
        <button class="btn btn-ghost" type="button" id="heroDetailsBtn">Notes &amp; Details</button>
      </div>
      ${extraLinksHtml}
    `;

    document.getElementById("heroOpenSpecBtn")?.addEventListener("click", () => openStepModal(next.id));
    document.getElementById("heroDetailsBtn")?.addEventListener("click", () => openStepModal(next.id));
    document.getElementById("heroMarkDoneBtn")?.addEventListener("click", () => {
      toggleComplete(next.id, true);
    });
  }

  // Filter logic
  function stepMatchesFilter(step) {
    if (activeFilter === "remaining" && isDone(step.id)) return false;
    if (activeFilter === "completed" && !isDone(step.id)) return false;
    if (activeFilter === "hf-agents" && step.cert !== "hf-agents") return false;
    if (activeFilter === "hf-llm" && step.cert !== "hf-llm") return false;
    if (activeFilter === "build" && step.type !== "build") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = [
        step.code,
        step.title,
        step.platform,
        step.intro,
        step.moduleTitle,
        step.phase,
        ...(step.focusPoints || []),
        ...(step.buildSpec ? [step.buildSpec.folder, step.buildSpec.goal, ...step.buildSpec.deliverables] : [])
      ].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  }

  // Render Modules Accordion
  function renderModules() {
    const container = document.getElementById("modulesContainer");
    const next = getNextStep();
    const nextId = next ? next.id : null;
    const isFiltering = activeFilter !== "all" || searchQuery.trim().length > 0;

    let visibleModulesCount = 0;
    const htmlParts = [];

    CURRICULUM.forEach((mod) => {
      const modSteps = ALL_STEPS.filter((s) => s.moduleId === mod.id);
      const filteredSteps = modSteps.filter(stepMatchesFilter);
      if (isFiltering && filteredSteps.length === 0) return;

      visibleModulesCount++;
      const modDone = modSteps.filter((s) => isDone(s.id)).length;
      const modPct = Math.round((modDone / modSteps.length) * 100);
      const isOpen = isFiltering || openModules.has(mod.id);
      const isActiveMod = next && next.moduleId === mod.id;

      const stepsHtml = filteredSteps.map((step) => {
        const done = isDone(step.id);
        const isNext = step.id === nextId;
        const hasNote = Boolean((state.notes[step.id] || "").trim());
        const rowClasses = [
          "step-row",
          done ? "is-done" : "",
          isNext ? "is-next" : "",
          step.type === "build" ? "is-build" : ""
        ].filter(Boolean).join(" ");

        return `
          <div class="${rowClasses}" data-step-id="${escapeHtml(step.id)}">
            <button class="check-btn ${done ? "checked" : ""}" type="button" data-action="toggle" data-id="${escapeHtml(step.id)}" aria-label="Mark ${escapeHtml(step.title)} complete">
              ${done ? "✓" : ""}
            </button>
            <div class="step-main" data-action="open" data-id="${escapeHtml(step.id)}">
              <div class="step-title-line">
                <span class="step-code">${escapeHtml(step.code)}</span>
                <span class="step-title">${escapeHtml(step.title)}</span>
              </div>
              <div class="step-meta">
                ${platformBadgeHtml(step)}
                ${certBadgeHtml(step)}
                <span class="badge badge-time">${escapeHtml(step.duration)}</span>
                ${isNext ? `<span class="badge badge-hf-llm">Next Up</span>` : ""}
                ${hasNote ? `<span class="note-indicator">✎ Note</span>` : ""}
              </div>
            </div>
            <button class="btn btn-ghost btn-sm step-open-btn" type="button" data-action="open" data-id="${escapeHtml(step.id)}">
              ${step.type === "build" ? "Spec" : "Open"}
            </button>
          </div>
        `;
      }).join("");

      const gateHtml = mod.gateQuestions && mod.gateQuestions.length
        ? `
          <details class="gate-box">
            <summary class="gate-header">
              <span>Module ${mod.number} Verbal Gate (${mod.gateQuestions.length} Phone Flashcards)</span>
              <span class="muted-hint">Tap to self-test</span>
            </summary>
            <div class="flashcard-list">
              ${mod.gateQuestions.map((gq, i) => `
                <details class="flashcard">
                  <summary>Q${i + 1}: ${escapeHtml(gq.q)}</summary>
                  <p>${escapeHtml(gq.a)}</p>
                </details>
              `).join("")}
            </div>
          </details>
        `
        : "";

      htmlParts.push(`
        <article class="module-card ${isOpen ? "open" : ""} ${isActiveMod ? "is-active-module" : ""}" data-module-id="${escapeHtml(mod.id)}">
          <button class="module-header" type="button" data-action="toggle-module" data-module-id="${escapeHtml(mod.id)}" aria-expanded="${isOpen}">
            <div>
              <div class="module-phase">${escapeHtml(mod.phase)} · Module ${mod.number}</div>
              <h3 class="module-title">${escapeHtml(mod.title)}</h3>
              <p class="module-subtitle">${escapeHtml(mod.subtitle)}</p>
            </div>
            <div class="module-right">
              <span class="module-count">${modDone}/${modSteps.length}</span>
              <span class="chevron" aria-hidden="true">▼</span>
            </div>
          </button>
          <div class="module-progress-bar">
            <div class="progress-fill" style="width: ${modPct}%"></div>
          </div>
          ${isOpen ? `<div class="module-body">${stepsHtml}${gateHtml}</div>` : ""}
        </article>
      `);
    });

    if (visibleModulesCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>No matching steps found.</strong></p>
          <p>Try clearing your search or switching back to the <em>All</em> filter.</p>
        </div>
      `;
    } else {
      container.innerHTML = htmlParts.join("");
    }
  }

  // Toggle step completion
  function toggleComplete(stepId, autoAdvanceToast = false) {
    const step = ALL_STEPS.find((s) => s.id === stepId);
    if (!step) return;

    if (state.completed[stepId]) {
      delete state.completed[stepId];
      showToast(`Marked ${step.code} as remaining.`);
    } else {
      state.completed[stepId] = new Date().toISOString();
      const upcoming = getNextStep();
      if (upcoming) {
        openModules.add(upcoming.moduleId);
        showToast(autoAdvanceToast
          ? `Done! Next up: ${upcoming.code} ${upcoming.title}`
          : `Completed ${step.code}!`);
      } else {
        showToast("All 35 steps complete — huge milestone!");
      }
    }

    saveState();
    renderAll();
    if (activeModalStepId === stepId) {
      renderStepModal(stepId);
    }
  }

  // Step Detail & Build Spec Modal
  function openStepModal(stepId) {
    activeModalStepId = stepId;
    renderStepModal(stepId);
    document.getElementById("stepModalBackdrop").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeStepModal() {
    activeModalStepId = null;
    document.getElementById("stepModalBackdrop").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderStepModal(stepId) {
    const idx = ALL_STEPS.findIndex((s) => s.id === stepId);
    if (idx === -1) return;
    const step = ALL_STEPS[idx];
    const done = isDone(step.id);
    const prevStep = idx > 0 ? ALL_STEPS[idx - 1] : null;
    const nextStep = idx < ALL_STEPS.length - 1 ? ALL_STEPS[idx + 1] : null;

    document.getElementById("modalBadges").innerHTML = `
      <span class="badge badge-time">Step ${step.globalIndex}/${ALL_STEPS.length}</span>
      ${platformBadgeHtml(step)}
      ${certBadgeHtml(step)}
      <span class="badge badge-time">${escapeHtml(step.duration)}</span>
    `;

    let buildSpecHtml = "";
    if (step.buildSpec) {
      const spec = step.buildSpec;
      const savedChecks = state.checklists[step.id] || {};
      buildSpecHtml = `
        <div class="spec-card">
          <div class="section-heading" style="color: var(--emerald);">Hands-On Build Spec · ${escapeHtml(spec.folder)} (No Solutions)</div>
          <p class="modal-desc" style="margin-bottom: 10px;"><strong>Goal:</strong> ${escapeHtml(spec.goal)}</p>

          <div class="section-heading">Deliverables to Build</div>
          <ul class="spec-list">
            ${spec.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}
          </ul>

          <div class="section-heading" style="margin-top: 12px;">Strict Constraints</div>
          <ul class="spec-list">
            ${spec.constraints.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
          </ul>

          <div class="section-heading" style="margin-top: 12px;">Acceptance Checklist (Tap as you verify)</div>
          <div>
            ${spec.checklist.map((item, i) => {
              const checked = Boolean(savedChecks[i]);
              return `
                <label class="checklist-item ${checked ? "checked" : ""}">
                  <input type="checkbox" data-check-step="${escapeHtml(step.id)}" data-check-idx="${i}" ${checked ? "checked" : ""} />
                  <span>${escapeHtml(item)}</span>
                </label>
              `;
            }).join("")}
          </div>

          <div class="section-heading" style="margin-top: 12px;">2-Minute Verbal Defense Questions</div>
          <ol class="spec-list">
            ${spec.defenseQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}
          </ol>

          <div class="btn-row" style="margin-top: 12px;">
            <a class="btn btn-secondary btn-sm" href="${escapeHtml(spec.readmeUrl)}" target="_blank" rel="noopener noreferrer">View Full README Spec on GitHub ↗</a>
          </div>
        </div>
      `;
    }

    const linksHtml = `
      <div class="section-block">
        <div class="section-heading">Verified Deep-Links</div>
        <div class="btn-row" style="margin-top: 0;">
          <a class="btn btn-primary" href="${escapeHtml(step.primaryLink.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(step.primaryLink.label)} ↗</a>
          ${(step.extraLinks || []).map((l) => `
            <a class="btn btn-secondary btn-sm" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>
          `).join("")}
        </div>
      </div>
    `;

    const noteVal = state.notes[step.id] || "";
    document.getElementById("stepModalBody").innerHTML = `
      <h2 class="modal-step-title" id="modalStepTitle">${escapeHtml(step.code)} · ${escapeHtml(step.title)}</h2>
      <p class="modal-desc">${escapeHtml(step.intro)}</p>

      <div class="focus-box">
        <div class="focus-title">${step.type === "build" ? "Build Focus" : "What to Focus On"}</div>
        <ul class="focus-list">
          ${step.focusPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
        </ul>
      </div>

      ${linksHtml}
      ${buildSpecHtml}

      <div class="section-block">
        <label class="field-label" for="stepNoteInput">Personal Notes &amp; Key Takeaways (Auto-saved)</label>
        <textarea id="stepNoteInput" class="notes-textarea" rows="3" placeholder="Jot down concepts that clicked, bugs you hit, or questions to revisit...">${escapeHtml(noteVal)}</textarea>
      </div>
    `;

    document.getElementById("stepModalFooter").innerHTML = `
      <div class="btn-row" style="margin-top: 0;">
        <button class="btn btn-ghost btn-sm" type="button" id="modalPrevBtn" ${prevStep ? "" : "disabled"}>← Prev</button>
        <button class="btn btn-ghost btn-sm" type="button" id="modalNextBtn" ${nextStep ? "" : "disabled"}>Next →</button>
      </div>
      <button class="btn ${done ? "btn-secondary" : "btn-success"}" type="button" id="modalToggleDoneBtn">
        ${done ? "✓ Completed (Undo)" : "✓ Mark Complete"}
      </button>
    `;

    // Wire modal listeners
    const noteEl = document.getElementById("stepNoteInput");
    noteEl.addEventListener("input", () => {
      state.notes[step.id] = noteEl.value;
      saveState();
      renderModules();
    });

    document.querySelectorAll("[data-check-step]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const sId = e.target.getAttribute("data-check-step");
        const cIdx = e.target.getAttribute("data-check-idx");
        if (!state.checklists[sId]) state.checklists[sId] = {};
        state.checklists[sId][cIdx] = e.target.checked;
        e.target.closest(".checklist-item").classList.toggle("checked", e.target.checked);
        saveState();
      });
    });

    document.getElementById("modalToggleDoneBtn").addEventListener("click", () => {
      const wasDone = isDone(step.id);
      toggleComplete(step.id, true);
      if (!wasDone && nextStep) {
        renderStepModal(nextStep.id);
        activeModalStepId = nextStep.id;
      }
    });

    if (prevStep) {
      document.getElementById("modalPrevBtn").addEventListener("click", () => {
        activeModalStepId = prevStep.id;
        renderStepModal(prevStep.id);
      });
    }
    if (nextStep) {
      document.getElementById("modalNextBtn").addEventListener("click", () => {
        activeModalStepId = nextStep.id;
        renderStepModal(nextStep.id);
      });
    }
  }

  // Sync & Backup Modal
  function encodeSyncCode(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return "AILAB1:" + btoa(binary);
  }

  function decodeSyncInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) throw new Error("Empty input");
    if (trimmed.startsWith("AILAB1:")) {
      const b64 = trimmed.slice(7);
      const binary = atob(b64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    return JSON.parse(trimmed);
  }

  function openSyncModal() {
    document.getElementById("syncCodeBox").value = encodeSyncCode(state);
    document.getElementById("importSyncInput").value = "";
    document.getElementById("syncModalBackdrop").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeSyncModal() {
    document.getElementById("syncModalBackdrop").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function applyImportedState(parsed) {
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup object");
    state = {
      completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
      checklists: parsed.checklists && typeof parsed.checklists === "object" ? parsed.checklists : {},
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {}
    };
    saveState();
    ensureActiveModuleOpen();
    renderAll();
    closeSyncModal();
    showToast("Progress restored successfully!");
  }

  // Theme handling
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f8fafc" : "#0b1120");
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch {}
    applyTheme(saved === "light" ? "light" : "dark");
  }

  // Master Render
  function renderAll() {
    renderStats();
    renderHero();
    renderModules();
  }

  // Global Event Wiring
  function bindEvents() {
    // Module & Step delegation
    document.getElementById("modulesContainer").addEventListener("click", (e) => {
      const modBtn = e.target.closest('[data-action="toggle-module"]');
      if (modBtn) {
        const modId = modBtn.getAttribute("data-module-id");
        if (openModules.has(modId)) openModules.delete(modId);
        else openModules.add(modId);
        renderModules();
        return;
      }

      const toggleBtn = e.target.closest('[data-action="toggle"]');
      if (toggleBtn) {
        toggleComplete(toggleBtn.getAttribute("data-id"));
        return;
      }

      const openEl = e.target.closest('[data-action="open"]');
      if (openEl) {
        openStepModal(openEl.getAttribute("data-id"));
      }
    });

    // Filters
    document.getElementById("filterPills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      document.querySelectorAll("#filterPills .pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.getAttribute("data-filter");
      renderModules();
    });

    // Search
    document.getElementById("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderModules();
    });

    // Theme toggle
    document.getElementById("themeBtn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Step modal close
    document.getElementById("closeStepModal").addEventListener("click", closeStepModal);
    document.getElementById("stepModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "stepModalBackdrop") closeStepModal();
    });

    // Sync modal
    document.getElementById("syncBtn").addEventListener("click", openSyncModal);
    document.getElementById("closeSyncModal").addEventListener("click", closeSyncModal);
    document.getElementById("syncModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "syncModalBackdrop") closeSyncModal();
    });

    document.getElementById("copySyncCodeBtn").addEventListener("click", async () => {
      const val = document.getElementById("syncCodeBox").value;
      try {
        await navigator.clipboard.writeText(val);
        showToast("Sync code copied to clipboard!");
      } catch {
        document.getElementById("syncCodeBox").select();
        document.execCommand("copy");
        showToast("Sync code copied!");
      }
    });

    document.getElementById("downloadJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ai-engineering-lab-progress-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup JSON downloaded.");
    });

    document.getElementById("importSyncBtn").addEventListener("click", () => {
      const raw = document.getElementById("importSyncInput").value;
      try {
        applyImportedState(decodeSyncInput(raw));
      } catch {
        showToast("Invalid Sync Code or JSON format.");
      }
    });

    document.getElementById("uploadJsonInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          applyImportedState(decodeSyncInput(String(reader.result || "")));
        } catch {
          showToast("Could not parse uploaded JSON file.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("resetProgressBtn").addEventListener("click", () => {
      if (!confirm("Reset all completed steps, lab checklists, and notes on this device?")) return;
      state = defaultState();
      saveState();
      openModules.clear();
      ensureActiveModuleOpen();
      renderAll();
      closeSyncModal();
      showToast("Progress reset.");
    });

    // Escape closes modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (activeModalStepId) closeStepModal();
        else closeSyncModal();
      }
    });

    // Floating Jump-to-Next button
    const fab = document.getElementById("jumpNextBtn");
    const heroEl = document.getElementById("nextUpCard");
    window.addEventListener("scroll", () => {
      const rect = heroEl.getBoundingClientRect();
      fab.classList.toggle("hidden", rect.bottom > 80);
    }, { passive: true });
    fab.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Boot
  initTheme();
  ensureActiveModuleOpen();
  renderAll();
  bindEvents();
})();
