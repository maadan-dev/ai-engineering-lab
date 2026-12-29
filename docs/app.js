(() => {
  const CURRICULUM = window.AI_LAB_CURRICULUM || [];
  const DSA_PATTERNS = window.AI_LAB_DSA || [];
  const ALL_IQ = (window.AI_LAB_INTERVIEW || []).map((q, idx) => ({
    ...q,
    globalIndex: idx + 1
  }));
  const IQ_MODULES = [
    { num: 1, title: "Math, Losses & Autograd", subtitle: "Softmax stability, Log-Sum-Exp, cosine shapes, chain-rule accumulation & XOR non-linearity" },
    { num: 2, title: "Agents, Tools & Security", subtitle: "Bounded ReAct loops, AST vs eval() security, hallucinated tools, schemas & retry/backoff" },
    { num: 3, title: "Hybrid RAG & Evaluation", subtitle: "BM25 + dense embeddings, Reciprocal Rank Fusion, overlap chunking, Recall@k/MRR & faithfulness" },
    { num: 4, title: "PyTorch, Training & Evals", subtitle: "5-line training step, data leakage, Macro-F1 vs accuracy, masked pooling & overfitting diagnostics" },
    { num: 5, title: "Transformers, BPE & Mini-GPT", subtitle: "Byte-level BPE, causal -inf masking, 1/sqrt(d_k) scaling, Pre-LN stability & top-k/temperature" },
    { num: 6, title: "Fine-Tuning, LoRA & Production", subtitle: "Prompting vs RAG vs LoRA, ΔW = BA parameter math, QLoRA, prompt loss masking & FastAPI evals" }
  ];
  const CONFIG = window.AI_LAB_CONFIG || {
    repoUrl: "https://github.com/maadan-dev/ai-engineering-lab",
    storageKey: "ai_engineering_lab_progress_v1"
  };
  const THEME_KEY = "ai_engineering_lab_theme_v1";
  const TAB_KEY = "ai_engineering_lab_active_tab_v1";
  const CLOUD_SYNC_KEY = "ai_engineering_lab_cloud_sync_v1";
  const GIST_FILENAME = "ai-engineering-lab-progress.json";
  const GIST_DESCRIPTION = "AI Engineering Lab — Auto-Sync Progress (private)";

  // Flatten AI curriculum steps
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

  // Flatten DSA problems
  const ALL_DSA = [];
  DSA_PATTERNS.forEach((pat) => {
    pat.problems.forEach((prob) => {
      ALL_DSA.push({
        ...prob,
        patternId: pat.id,
        patternNumber: pat.number,
        patternTitle: pat.title,
        globalIndex: ALL_DSA.length + 1
      });
    });
  });

  // Spaced repetition intervals (days) for "Solved Cold"
  // Level 0 -> 1d (struggled/rewrite), 1 -> 4d, 2 -> 7d, 3 -> 14d (Mastered), 4 -> 30d, 5 -> 60d
  const COLD_INTERVALS = [4, 7, 14, 30, 60];

  const ENGINEER_RANKS = [
    { tier: "L1", title: "Apprentice", minXp: 0 },
    { tier: "L2", title: "Builder", minXp: 250 },
    { tier: "L3", title: "Systems Dev", minXp: 650 },
    { tier: "L4", title: "AI Engineer", minXp: 1300 },
    { tier: "L5", title: "Senior Architect", minXp: 2200 }
  ];

  function isoToLocalDateStr(iso) {
    if (!iso || typeof iso !== "string") return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatShortDate(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, "0");
    const nd = String(dt.getDate()).padStart(2, "0");
    return `${ny}-${nm}-${nd}`;
  }

  function daysBetween(fromStr, toStr) {
    const [y1, m1, d1] = fromStr.split("-").map(Number);
    const [y2, m2, d2] = toStr.split("-").map(Number);
    const t1 = new Date(y1, m1 - 1, d1).getTime();
    const t2 = new Date(y2, m2 - 1, d2).getTime();
    return Math.round((t2 - t1) / 86400000);
  }

  // State (backwards-compatible with existing AI-only progress)
  const defaultState = () => ({
    completed: {},       // { stepId: ISOString }
    tombstones: {},      // { stepId: ISOString } (tracks explicit unchecks for multi-device sync)
    checklists: {},      // { stepId: { idx: true } }
    notes: {},           // { stepId: string }
    dsa: {
      items: {},         // { lcId: { reps, level, lastSolved, nextReview, lastRating, note } }
      dates: {}          // { "YYYY-MM-DD": count }
    },
    interview: {
      items: {},         // { iqId: { reps, level, lastPracticed, nextReview, lastRating, note } }
      dates: {}          // { "YYYY-MM-DD": count }
    },
    rewrites: {},        // { rwId: { reps, lastDone } }
    updatedAt: null
  });

  let state = loadState();
  let cloudConfig = loadCloudConfig();
  let cloudSyncState = { status: cloudConfig.token ? "idle" : "off", message: "" };
  let cloudPushTimer = null;
  let lastCloudPullMs = 0;
  let cloudInFlight = false;
  let activeTab = loadActiveTab();
  let activeFilter = "all";
  let searchQuery = "";
  let openModules = new Set();

  let dsaFilter = "all";
  let dsaSearch = "";
  let openPatterns = new Set();
  let dsaFocusOverrideId = null;

  let iqFilter = "all";
  let iqSearch = "";
  let openIqModules = new Set();
  let iqFocusOverrideId = null;
  let iqRevealedId = null;
  let iqTimerSeconds = 120;
  let iqTimerInterval = null;
  let iqTimerRunning = false;

  let activeModal = null; // { kind: "ai" | "dsa", id: string }
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function normalizeState(parsed) {
    const base = defaultState();
    if (!parsed || typeof parsed !== "object") return base;
    return {
      completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
      tombstones: parsed.tombstones && typeof parsed.tombstones === "object" ? parsed.tombstones : {},
      checklists: parsed.checklists && typeof parsed.checklists === "object" ? parsed.checklists : {},
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
      dsa: {
        items: parsed.dsa && parsed.dsa.items && typeof parsed.dsa.items === "object" ? parsed.dsa.items : {},
        dates: parsed.dsa && parsed.dsa.dates && typeof parsed.dsa.dates === "object" ? parsed.dsa.dates : {}
      },
      interview: {
        items: parsed.interview && parsed.interview.items && typeof parsed.interview.items === "object" ? parsed.interview.items : {},
        dates: parsed.interview && parsed.interview.dates && typeof parsed.interview.dates === "object" ? parsed.interview.dates : {}
      },
      rewrites: parsed.rewrites && typeof parsed.rewrites === "object" ? parsed.rewrites : {},
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null
    };
  }

  function saveState(opts = {}) {
    if (!opts.preserveTimestamp) {
      state.updatedAt = new Date().toISOString();
    }
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
    } catch {
      showToast("Could not save to browser storage.");
    }
    if (!opts.skipCloudPush && cloudConfig.token) {
      scheduleCloudPush();
    }
  }

  function loadActiveTab() {
    if (window.location.hash === "#dsa") return "dsa";
    if (window.location.hash === "#interview") return "interview";
    if (window.location.hash === "#ai") return "ai";
    try {
      const saved = localStorage.getItem(TAB_KEY);
      return (saved === "dsa" || saved === "interview") ? saved : "ai";
    } catch {
      return "ai";
    }
  }

  function setActiveTab(tab) {
    activeTab = (tab === "dsa" || tab === "interview") ? tab : "ai";
    try { localStorage.setItem(TAB_KEY, activeTab); } catch {}
    document.getElementById("aiTrackView").classList.toggle("hidden", activeTab !== "ai");
    document.getElementById("dsaTrackView").classList.toggle("hidden", activeTab !== "dsa");
    document.getElementById("interviewTrackView")?.classList.toggle("hidden", activeTab !== "interview");
    document.getElementById("tabAiBtn").classList.toggle("active", activeTab === "ai");
    document.getElementById("tabDsaBtn").classList.toggle("active", activeTab === "dsa");
    document.getElementById("tabInterviewBtn")?.classList.toggle("active", activeTab === "interview");
    document.getElementById("tabAiBtn").setAttribute("aria-selected", String(activeTab === "ai"));
    document.getElementById("tabDsaBtn").setAttribute("aria-selected", String(activeTab === "dsa"));
    document.getElementById("tabInterviewBtn")?.setAttribute("aria-selected", String(activeTab === "interview"));
    updateFabVisibility();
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

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(successMsg))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("Could not copy automatically — select and copy manually.");
    } finally {
      document.body.removeChild(ta);
    }
  }

  // Curated per-step muscle-memory drills & noise filters for Modules 3–6 (and core steps)
  const STEP_TUTOR_EXTRAS = {
    "m3-s1": {
      skipNoise: "Skip vendor-specific cloud setup boilerplate; focus on embeddings, distance metrics (cosine vs L2 vs dot), metadata filtering, and why HNSW beats brute-force scan.",
      drills: [
        "Given 4 tiny 2D document vectors and 1 query vector, compute both Euclidean distance and cosine similarity in pure Python.",
        "Filter a list of chunk dicts by metadata (e.g., category == 'finance') BEFORE ranking Top-2.",
        "Explain with concrete numbers why brute-force scan works at N=5,000 but needs HNSW at N=5,000,000."
      ]
    },
    "m3-s2": {
      skipNoise: "Skip PyTorch tensor / CLS-pooling / GPU .to(device) boilerplate for now (covered cleanly in Module 4). Focus 100% on the semantic search flow: text -> embedding vector -> FAISS index -> Top-K nearest neighbors.",
      drills: [
        "Write a tiny pure-NumPy Top-K nearest-neighbor search over a (10, 4) normalized matrix and trace every shape.",
        "Show one concrete query where exact keyword search beats dense embeddings (e.g., error code 'ERR-4092') and one where dense beats keyword (synonyms)."
      ]
    },
    "m3-s3": {
      skipNoise: "Skip memorizing smolagents/LlamaIndex wrapper classes; focus on the architecture difference between naive static RAG and Agentic RAG (query rewriting + tool-driven retrieval + self-correction).",
      drills: [
        "Trace a 2-step Agentic RAG flow where query #1 returns irrelevant chunks and the agent rewrites query #2.",
        "Write a tiny Python function that decides whether retrieved chunks have enough evidence or should return 'Insufficient context' instead of hallucinating."
      ]
    },
    "m3-s4": {
      skipNoise: "Skip enterprise observability platform setup; focus on retrieval metrics (Recall@k, MRR@k), faithfulness vs. relevance, and slice-based evaluation.",
      drills: [
        "Compute Recall@3, Recall@5, and MRR@5 by hand and in Python for 3 toy queries (including a 0-hit query).",
        "Given 4 queries across 'exact_code' and 'semantic' slices, compute per-slice averages and show how an overall average hides a broken slice."
      ]
    },
    "m3-s5": {
      skipNoise: "Do NOT write any Lab 03 solution files for me. Drill the building blocks on tiny toy data first so I can write ingest.py, retriever.py, and evaluate.py myself.",
      drills: [
        "Drill 1: Split a 25-word sentence into overlapping windows of max 10 words with 3-word overlap (verify the last word is never dropped).",
        "Drill 2: Compute Reciprocal Rank Fusion (1 / (60 + rank)) by hand on two 3-item ranked lists with a tie.",
        "Drill 3: Write Recall@k and MRR@k from scratch on toy ID lists."
      ]
    },
    "m4-s1": {
      skipNoise: "Skip memorization of dozens of model checkpoints; focus on how AutoTokenizer turns text into input_ids + attention_mask, and how AutoModel outputs raw logits (NOT probabilities!).",
      drills: [
        "Trace shapes step-by-step: batch of 2 sentences -> padded input_ids (2, T) -> attention_mask (2, T) -> logits (2, num_classes).",
        "Explain why padding tokens need attention_mask = 0 during pooling or attention."
      ]
    },
    "m4-s2": {
      skipNoise: "Skip memorizing every TrainingArguments flag; focus on dynamic padding (collate_fn), train/val/test leakage prevention, and why DataLoader batches variable-length sequences.",
      drills: [
        "Write a pure-Python pad_batch function that pads [[2,3,4], [5]] to equal length with pad_id=0 and builds its 1/0 mask.",
        "Write a stratified split over 20 toy labels and verify 0 index overlap between train/val/test."
      ]
    },
    "m4-s3": {
      skipNoise: "Focus intensely on the exact 5-line PyTorch training step and what breaks if you forget each line (model.train/eval, zero_grad, backward, clip_grad_norm, step, torch.no_grad).",
      drills: [
        "Walk through a 1-batch forward + backward + weight update step on a tiny 2-layer PyTorch nn.Module.",
        "Diagnose 3 synthetic train_loss vs val_loss curves (underfitting, overfitting, healthy) and name the exact lever to fix each."
      ]
    },
    "m4-s4": {
      skipNoise: "Skip cloud MLOps infrastructure; focus on reproducible local MLflow logging, Macro-F1 vs. raw accuracy on imbalanced classes, and high-confidence error analysis.",
      drills: [
        "Compute Macro-F1 by hand and in Python on an imbalanced 5-sample dataset where raw accuracy is 60% but Macro-F1 exposes class collapse.",
        "Sort 5 toy predictions to extract the top-2 highest-confidence mistakes."
      ]
    },
    "m4-s5": {
      skipNoise: "Intern priority: nail tensor shapes and the 5-line PyTorch training loop (zero_grad → forward → loss → backward → step). Keep heavy MLOps/MLflow boilerplate light and guide me through data.py, model.py, and train.py one function at a time — never write Lab 04 solution code for me.",
      drills: [
        "Drill 1: Masked mean pooling over a (2, 4, 8) tensor using a (2, 4) attention_mask.",
        "Drill 2: Sanity-check overfit a single 8-row batch to loss < 0.05."
      ]
    },
    "m5-s1": {
      skipNoise: "Focus on next-token prediction as classification over vocab_size, log-likelihood / cross-entropy starting at ln(V), and embedding lookup tables.",
      drills: [
        "Verify why an untrained uniform model over V=64 tokens starts at loss ln(64) ≈ 4.16.",
        "Build a tiny bigram count table in pure Python and sample 10 characters."
      ]
    },
    "m5-s2": {
      skipNoise: "Skip Hugging Face Rust tokenizer internals; focus 100% on byte-level BPE (UTF-8 bytes 0..255 -> count adjacent pairs -> merge most frequent -> apply merges in exact training order).",
      drills: [
        "Write a pure-Python function count_pairs(ids) and merge_pair(ids, pair, new_id) on 'aaabdaaabac'.",
        "Verify why applying merges in training priority order (lowest new_id first) matters during encode()."
      ]
    },
    "m5-s3": {
      skipNoise: "Focus deeply on tensor shapes (B, T, C) -> (B, nh, T, hs), scaled dot-product Q @ K.T / sqrt(hs), and why causal -inf masking MUST happen BEFORE softmax.",
      drills: [
        "Trace every tensor shape transition inside CausalSelfAttention for B=2, T=8, C=32, nh=4.",
        "Show on a 3x3 matrix why setting future weights to -inf BEFORE softmax differs from zeroing AFTER softmax."
      ]
    },
    "m5-s4": {
      skipNoise: "Intern priority: focus on byte-level BPE merges and tracing CausalSelfAttention shapes on tiny CPU tensors (e.g., B=2, T=4, C=8, nh=2). Keep training tiny and CPU-friendly — never write Lab 05 solution code for me.",
      drills: [
        "Drill 1: Write a tiny causality test proving mutating token t+1 leaves logits 0..t unchanged.",
        "Drill 2: Implement temperature + top-k filtering on a 1D logit vector."
      ]
    },
    "m6-s1": {
      skipNoise: "Focus on chat templates (system/user/assistant roles), loss masking on prompt tokens vs. assistant completion tokens, and why strict structured-output tasks need objective grading.",
      drills: [
        "Inspect a formatted chat-template string and identify which tokens get loss computed.",
        "Write a small JSON-fence stripper + Pydantic validator that returns None instead of crashing on malformed LLM output."
      ]
    },
    "m6-s2": {
      skipNoise: "Focus on the linear algebra of LoRA (ΔW = B @ A, why B initializes to 0 and A randomly), parameter savings calculation, and LoRA vs. QLoRA (4-bit NF4) trade-offs.",
      drills: [
        "Compute trainable LoRA parameters by hand for W in R^{4096 x 4096} with rank r=8 across 4 projections x 32 layers.",
        "Decide for 3 concrete product scenarios whether to use Prompting, RAG, or LoRA fine-tuning — and justify why."
      ]
    },
    "m6-s4": {
      skipNoise: "Focus on the 3 ML test types (Minimum Functionality, Invariance, Directional), train/eval leakage checks, and FastAPI Pydantic contracts with offline stub predictors.",
      drills: [
        "Write a text normalizer + train/eval duplicate leakage detector catching whitespace/casing duplicates.",
        "Design 1 Minimum Functionality, 1 Invariance, and 1 Directional test for a ticket-routing model."
      ]
    },
    "m6-s6": {
      skipNoise: "Intern priority: master LoRA rank math (ΔW = B @ A), Prompting vs. RAG vs. LoRA decision-making, and 1 clean FastAPI + Pydantic endpoint with an offline stub predictor (massive internship signal!). Keep heavy GPU training headaches optional.",
      drills: [
        "Drill 1: Compute trainable LoRA params for W in R^(4096x4096) with r=8 in pure Python and explain why B starts at 0.",
        "Drill 2: Build 1 FastAPI POST /predict route with Pydantic input/output validation and test it with TestClient."
      ]
    }
  };

  // Pass #2: 12 Curated 15-Minute Blank-File Core Rewrites (2 per Lab 01–06)
  const CORE_REWRITES = [
    {
      id: "rw-1a",
      lab: "Lab 01",
      name: "cosine_similarity_matrix",
      file: "similarity.py",
      focus: "Vectorized (N, D) @ (D,) normalized dot product + zero-vector guard.",
      toyExample: "docs = np.array([[3.0, 4.0], [0.0, 0.0], [0.6, 0.8]]), q = np.array([0.6, 0.8]) -> np.array([1.0, 0.0, 1.0])"
    },
    {
      id: "rw-1b",
      lab: "Lab 01",
      name: "softmax",
      file: "activations.py",
      focus: "Numerically stable max-shifted softmax with temperature scaling.",
      toyExample: "softmax(np.array([1000.0, 1001.0, 1002.0])) -> sums to 1.0 with zero NaN/inf"
    },
    {
      id: "rw-2a",
      lab: "Lab 02",
      name: "safe_calculator",
      file: "tools.py",
      focus: "Safe AST math evaluator rejecting imports, calls, and code injection.",
      toyExample: "safe_calculator('(2 + 3) * 4') -> 20.0; safe_calculator('__import__(\"os\").system(\"ls\")') -> raises ValueError"
    },
    {
      id: "rw-2b",
      lab: "Lab 02",
      name: "run_agent",
      file: "agent.py",
      focus: "Bounded ReAct loop handling tool calls, unknown-tool recovery, and max_steps.",
      toyExample: "Mock LLM returns tool call -> execute tool -> append observation -> return final answer (max_steps=4)"
    },
    {
      id: "rw-3a",
      lab: "Lab 03",
      name: "split_with_overlap",
      file: "ingest.py",
      focus: "Sliding word window with max_words, overlap_words, and tail preservation.",
      toyExample: "split_with_overlap('w0 w1 w2 w3 w4 w5 w6', max_words=4, overlap_words=1) -> ['w0 w1 w2 w3', 'w3 w4 w5 w6']"
    },
    {
      id: "rw-3b",
      lab: "Lab 03",
      name: "reciprocal_rank_fusion",
      file: "retriever.py",
      focus: "Pure-Python RRF with per-list dedup and deterministic (-score, chunk_id) tie-breaking.",
      toyExample: "reciprocal_rank_fusion([['a', 'b'], ['b', 'c']], k_rrf=60) -> 'b' ranks #1 (1/62 + 1/61)"
    },
    {
      id: "rw-4a",
      lab: "Lab 04",
      name: "pad_batch",
      file: "data.py",
      focus: "Dynamic batch padding + 1/0 attention_mask for variable-length sequences.",
      toyExample: "pad_batch([[2, 3, 4], [5]], pad_id=0) -> ids=[[2, 3, 4], [5, 0, 0]], mask=[[1, 1, 1], [1, 0, 0]]"
    },
    {
      id: "rw-4b",
      lab: "Lab 04",
      name: "train_one_epoch",
      file: "train.py",
      focus: "5-line PyTorch training step: zero_grad, forward, loss, backward, step.",
      toyExample: "Tiny 2-layer nn.Module over 8 synthetic rows -> verify loss decreases after 1 epoch"
    },
    {
      id: "rw-5a",
      lab: "Lab 05",
      name: "train_bpe",
      file: "bpe.py",
      focus: "Count adjacent token pairs and merge the most frequent pair repeatedly.",
      toyExample: "ids = [97, 97, 97, 98, 100, 97, 97, 97] -> merge most frequent (97, 97) into 256 -> [256, 97, 98, 100, 256, 97]"
    },
    {
      id: "rw-5b",
      lab: "Lab 05",
      name: "CausalSelfAttention.forward",
      file: "gpt.py",
      focus: "Q @ K.T / sqrt(hs) with lower-triangular -inf causal mask before softmax.",
      toyExample: "x shape (2, 4, 8) with nh=2, hs=4 -> output shape (2, 4, 8), future token mutation causes 0 change at earlier steps"
    },
    {
      id: "rw-6a",
      lab: "Lab 06",
      name: "lora_param_count",
      file: "notes.md / script",
      focus: "Compute trainable LoRA params (d_in * r + r * d_out) and % reduction vs full W.",
      toyExample: "lora_param_count(4096, 4096, r=8) -> full=16777216, lora=65536 (~0.39%)"
    },
    {
      id: "rw-6b",
      lab: "Lab 06",
      name: "predict_endpoint",
      file: "api.py",
      focus: "FastAPI POST /predict route with strict Pydantic request/response schemas.",
      toyExample: "POST /predict {'text': 'reset pwd'} -> 200 {'label': 'auth', 'confidence': 0.92}; missing field -> 422"
    }
  ];

  function buildTutorPrompt(step) {
    const extra = STEP_TUTOR_EXTRAS[step.id] || null;
    const isBuild = step.type === "build";
    const lines = [
      `Act as my patient, rigorous Senior AI Engineering Tutor for Step ${step.code}: "${step.title}" (${step.platform} — Module ${step.moduleNumber}: ${step.moduleTitle}).`,
      ``,
      `About me: I have a B.Sc. in Mathematics and learn best through worked examples, small muscle-memory coding drills, and explaining concepts in plain English — NOT by skimming or blind copy-pasting.`,
      ``,
      `## Context for This Step`,
      step.intro,
      ``,
      `## Must-Master Concepts`,
      ...(step.focusPoints || []).map((pt) => `- ${pt}`),
    ];

    if (extra && extra.skipNoise) {
      lines.push(``, `## What to Skip / Keep Light For Now`, `- ${extra.skipNoise}`);
    }

    if (isBuild && step.buildSpec) {
      lines.push(
        ``,
        `## Target Lab Spec (${step.buildSpec.folder})`,
        `- Goal: ${step.buildSpec.goal}`,
        `- Strict Rule: NEVER write or dump the full lab solution code for me! Only warm me up with tiny toy-data drills and do Senior-Engineer PR reviews on rough drafts I write myself.`
      );
    }

    if (extra && extra.drills && extra.drills.length) {
      lines.push(``, `## Practical Muscle-Memory Drills to Walk Me Through`);
      extra.drills.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    }

    lines.push(
      ``,
      `## How to Teach Me (STRICT — Match How My Brain Works!)`,
      `I am targeting an **AI Engineering internship / junior role**, NOT memorizing senior boilerplate.`,
      `1. **ONE file & ONE function at a time:** Never dump a 3-file architecture or abstract callback signatures all at once.`,
      `2. **Concrete Toy \`Input → Output\` Example FIRST:** Before asking me for any code, show the exact small Python list/dict/array going in and the exact value coming out (with real numbers, no abstract types).`,
      `3. **5-to-8-Line Guided Bites:** Break the function into tiny 5–8 line bites. Let ME write each bite first, review it bluntly, and wait for my reply before moving to the next bite.`,
      `4. **Intern-Ready Clarity & Recall Check:** Use plain English and concrete numbers before textbook jargon, then close with 2 short plain-English recall questions.`,
      ``,
      `Reference material: ${step.primaryLink ? step.primaryLink.url : CONFIG.repoUrl}`,
      ``,
      `Start with Stage 1 ONLY (1 concrete toy input → output example in plain English), then pause for my reply.`
    );

    return lines.join("\n");
  }

  function buildDsaTutorPrompt(prob) {
    const pat = DSA_PATTERNS.find((x) => x.id === prob.patternId);
    const isTreeOrGraph = /tree|graph|dfs|bfs|trie|topological|union/i.test(prob.patternTitle || "");
    const lines = [
      `Act as my patient, Socratic DSA Tutor for LeetCode #${prob.num}: "${prob.title}" (${prob.difficulty} — Pattern ${prob.patternNumber}: ${prob.patternTitle}).`,
      ``,
      `About me: I have a B.Sc. in Mathematics. I am comfortable with Arrays/Hashing, Two Pointers, and Sliding Window, and I build real mastery through tiny visual traces and muscle-memory warmups — NOT by being handed full solutions.`,
      ``,
      `## Problem Context`,
      `- Target complexity: ${prob.complexity}`,
      `- Why this problem matters: ${prob.why}`,
      pat && pat.mentalModel ? `- Pattern Mental Model: ${pat.mentalModel}` : "",
      ``,
      `## Strict Rules (DO NOT VIOLATE)`,
      `1. **NEVER give me the full Python solution to LeetCode #${prob.num}!** Even if I struggle, give me a 1-line invariant nudge instead of writing the solution.`,
      `2. **Start with a tiny visual trace first:** ${isTreeOrGraph ? "Draw a tiny 4-node ASCII tree/graph (different from LeetCode's main example) and trace the recursion stack or queue state step by step so I literally see what happens at each node." : "Walk through a tiny 4-element example by hand showing every pointer/window/map update at each iteration."}`,
      `3. **Tiny Warmup Before the Real Problem:** Give me 1 miniature prerequisite coding warmup (5–8 lines of Python) to build muscle memory for the exact mechanic (e.g., base case, visited set, or pointer invariant). Wait for me to write it first.`,
      `4. **Review my draft:** Once I attempt #${prob.num} myself and paste my rough draft, review it like a senior interviewer: check base cases, off-by-one bugs, and time/space complexity.`,
      ``,
      `Start with Step 1 (plain-English pattern intuition + tiny 4-item visual trace) and pause for my reply.`
    ].filter((l, i, arr) => !(l === "" && arr[i - 1] === ""));
    return lines.join("\n");
  }

  function buildInterviewCoachPrompt(q) {
    return [
      `Act as a Senior AI Engineering Interviewer conducting a 5-minute oral defense with me.`,
      ``,
      `## Interview Question (Module ${q.module}: ${q.topic})`,
      `"${q.question}"`,
      ``,
      `## How to Run This Mock Interview`,
      `1. Wait for ME to give my answer first — do NOT reveal the ideal answer yet.`,
      `2. Grade my answer bluntly against these key engineering points:`,
      ...(q.rubric || []).map((r, i) => `   ${i + 1}. ${r}`),
      `3. Tell me specifically what was strong, what was vague/hand-wavy, and what a senior interviewer would probe next.`,
      `4. Then hit me with this follow-up question: "${q.followUp}"`,
      ``,
      `Ask me the question now and wait for my response.`
    ].join("\n");
  }

  function platformBadgeHtml(step) {
    const cls = `badge badge-${step.platformKey || "hf-llm"}`;
    return `<span class="${cls}">${escapeHtml(step.platform)}</span>`;
  }

  function certBadgeHtml(step) {
    if (step.cert === "hf-agents") return `<span class="badge badge-cert">HF Agents Cert</span>`;
    if (step.cert === "hf-llm") return `<span class="badge badge-cert">HF LLM Cert</span>`;
    return "";
  }

  function ensureActiveGroupsOpen() {
    const next = getNextStep();
    if (next) openModules.add(next.moduleId);
    else if (CURRICULUM.length) openModules.add(CURRICULUM[CURRICULUM.length - 1].id);

    const workout = getTodayDsaTarget();
    if (workout) openPatterns.add(workout.problem.patternId);
    else if (DSA_PATTERNS.length) openPatterns.add(DSA_PATTERNS[0].id);

    const iqTarget = getTodayIqTarget();
    if (iqTarget) openIqModules.add(iqTarget.question.module);
    else openIqModules.add(1);
  }

  // =========================================================================
  // AI ENGINEERING TRACK RENDERING
  // =========================================================================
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
    document.getElementById("tabAiBadge").textContent = `${doneCount}/${total}`;

    const agentsSteps = ALL_STEPS.filter((s) => s.cert === "hf-agents");
    const agentsDone = agentsSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("agentsCertVal").textContent = `${agentsDone}/${agentsSteps.length}`;
    document.getElementById("agentsCertBar").style.width =
      `${agentsSteps.length ? Math.round((agentsDone / agentsSteps.length) * 100) : 0}%`;

    const llmSteps = ALL_STEPS.filter((s) => s.cert === "hf-llm");
    const llmDone = llmSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("llmCertVal").textContent = `${llmDone}/${llmSteps.length}`;
    document.getElementById("llmCertBar").style.width =
      `${llmSteps.length ? Math.round((llmDone / llmSteps.length) * 100) : 0}%`;

    const labSteps = ALL_STEPS.filter((s) => s.type === "build");
    const labDone = labSteps.filter((s) => isDone(s.id)).length;
    document.getElementById("labsVal").textContent = `${labDone}/${labSteps.length}`;
    document.getElementById("labsBar").style.width =
      `${labSteps.length ? Math.round((labDone / labSteps.length) * 100) : 0}%`;
  }

  function renderHero() {
    const hero = document.getElementById("nextUpCard");
    const next = getNextStep();

    if (!next) {
      hero.innerHTML = `
        <div class="hero-eyebrow-row">
          <span class="next-tag">TRACK COMPLETE</span>
          <span class="hero-step-meta">${ALL_STEPS.length} / ${ALL_STEPS.length} steps finished</span>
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
        if (ALL_STEPS[0]) openAiModal(ALL_STEPS[0].id);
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
        <button class="btn btn-tutor" type="button" id="heroCopyTutorBtn" title="Copy a tailored Claude/ChatGPT tutor prompt for this step">✦ Copy Tutor Prompt</button>
        <button class="btn btn-success" type="button" id="heroMarkDoneBtn">✓ Mark Done &amp; Next</button>
        <button class="btn btn-ghost" type="button" id="heroDetailsBtn">Notes &amp; Details</button>
      </div>
      ${extraLinksHtml}
    `;

    document.getElementById("heroOpenSpecBtn")?.addEventListener("click", () => openAiModal(next.id));
    document.getElementById("heroDetailsBtn")?.addEventListener("click", () => openAiModal(next.id));
    document.getElementById("heroCopyTutorBtn")?.addEventListener("click", () => {
      copyTextToClipboard(buildTutorPrompt(next), `Copied AI Tutor Prompt for ${next.code}! Paste into Claude/ChatGPT.`);
    });
    document.getElementById("heroMarkDoneBtn")?.addEventListener("click", () => toggleComplete(next.id, true));
  }

  function stepMatchesFilter(step) {
    if (activeFilter === "remaining" && isDone(step.id)) return false;
    if (activeFilter === "completed" && !isDone(step.id)) return false;
    if (activeFilter === "hf-agents" && step.cert !== "hf-agents") return false;
    if (activeFilter === "hf-llm" && step.cert !== "hf-llm") return false;
    if (activeFilter === "build" && step.type !== "build") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = [
        step.code, step.title, step.platform, step.intro, step.moduleTitle, step.phase,
        ...(step.focusPoints || []),
        ...(step.buildSpec ? [step.buildSpec.folder, step.buildSpec.goal, ...step.buildSpec.deliverables] : [])
      ].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  }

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

    container.innerHTML = visibleModulesCount === 0
      ? `<div class="empty-state"><p><strong>No matching steps found.</strong></p><p>Try clearing your search or switching back to <em>All</em>.</p></div>`
      : htmlParts.join("");
  }

  function toggleComplete(stepId, autoAdvanceToast = false) {
    const step = ALL_STEPS.find((s) => s.id === stepId);
    if (!step) return;

    const beforeRank = computeXpAndRank().rank.tier;
    const beforeTrifecta = computeDailyTrifecta().allDone;
    let markedDone = false;

    if (state.completed[stepId]) {
      delete state.completed[stepId];
      state.tombstones[stepId] = new Date().toISOString();
      showToast(`Marked ${step.code} as remaining.`);
    } else {
      markedDone = true;
      state.completed[stepId] = new Date().toISOString();
      delete state.tombstones[stepId];
      const upcoming = getNextStep();
      if (upcoming) {
        openModules.add(upcoming.moduleId);
        showToast(autoAdvanceToast ? `Done! Next up: ${upcoming.code} ${upcoming.title}` : `Completed ${step.code}!`);
      } else {
        showToast("All 35 steps complete — huge milestone!");
      }
    }

    saveState();
    renderAll();
    if (markedDone) {
      checkAndCelebrate(beforeRank, beforeTrifecta, step.type === "build" ? "big" : "normal");
    }
    if (activeModal && activeModal.kind === "ai" && activeModal.id === stepId) {
      renderAiModal(stepId);
    }
  }

  // =========================================================================
  // DAILY DSA GYM — SPACED REPETITION ENGINE
  // =========================================================================
  function getDsaRecord(id) {
    return state.dsa.items[id] || null;
  }

  function getDsaStatus(id) {
    const rec = getDsaRecord(id);
    if (!rec || !rec.reps) return "unsolved";
    const today = todayStr();
    if (rec.nextReview && rec.nextReview <= today) return "due";
    if (rec.level >= 3) return "mastered"; // 14d+ interval
    return "learning";
  }

  function getDsaDueList() {
    const today = todayStr();
    return ALL_DSA
      .filter((p) => {
        const rec = getDsaRecord(p.id);
        return rec && rec.reps > 0 && rec.nextReview && rec.nextReview <= today;
      })
      .sort((a, b) => {
        const ra = getDsaRecord(a.id);
        const rb = getDsaRecord(b.id);
        return (ra.nextReview || "").localeCompare(rb.nextReview || "");
      });
  }

  function getDsaNextNew() {
    return ALL_DSA.find((p) => !getDsaRecord(p.id) || !getDsaRecord(p.id).reps) || null;
  }

  function getTodayDsaTarget() {
    if (dsaFocusOverrideId) {
      const custom = ALL_DSA.find((p) => p.id === dsaFocusOverrideId);
      if (custom) {
        const st = getDsaStatus(custom.id);
        return { mode: st === "due" ? "rewrite" : (st === "unsolved" ? "new" : "revisit"), problem: custom };
      }
    }
    const due = getDsaDueList();
    if (due.length > 0) return { mode: "rewrite", problem: due[0], dueCount: due.length };
    const nextNew = getDsaNextNew();
    if (nextNew) return { mode: "new", problem: nextNew, dueCount: 0 };

    // All 40 solved and none overdue -> pick earliest upcoming review for optional bonus rewrite
    const upcoming = [...ALL_DSA].sort((a, b) => {
      const ra = getDsaRecord(a.id);
      const rb = getDsaRecord(b.id);
      return (ra?.nextReview || "9999").localeCompare(rb?.nextReview || "9999");
    });
    return upcoming.length ? { mode: "bonus", problem: upcoming[0], dueCount: 0 } : null;
  }

  function computeDsaStreak() {
    const dates = state.dsa.dates || {};
    const today = todayStr();
    let streak = 0;
    let cursor = dates[today] > 0 ? today : addDays(today, -1);
    while (dates[cursor] > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function recordDsaAttempt(problemId, rating) {
    const prob = ALL_DSA.find((p) => p.id === problemId);
    if (!prob) return;

    const beforeRank = computeXpAndRank().rank.tier;
    const beforeTrifecta = computeDailyTrifecta().allDone;

    const today = todayStr();
    const prev = state.dsa.items[problemId] || { reps: 0, level: 0, note: "" };
    let nextLevel = prev.level || 0;
    let intervalDays = 1;

    if (rating === "hard") {
      // Struggled or peeked at hint -> rewrite tomorrow from scratch!
      nextLevel = 0;
      intervalDays = 1;
    } else if (rating === "good") {
      // Solved with effort -> revisit in 4 days (or 7d if already progressing)
      nextLevel = Math.min(Math.max(nextLevel, 1), 2);
      intervalDays = nextLevel === 1 ? 4 : 7;
    } else if (rating === "easy") {
      // Solved cold & clean -> step up spaced repetition interval
      nextLevel = Math.min((prev.reps > 0 ? nextLevel + 1 : 2), COLD_INTERVALS.length);
      intervalDays = COLD_INTERVALS[Math.min(nextLevel - 1, COLD_INTERVALS.length - 1)];
    }

    const nextReview = addDays(today, intervalDays);
    state.dsa.items[problemId] = {
      reps: (prev.reps || 0) + 1,
      level: nextLevel,
      lastSolved: today,
      nextReview,
      lastRating: rating,
      note: prev.note || ""
    };

    state.dsa.dates[today] = (state.dsa.dates[today] || 0) + 1;
    dsaFocusOverrideId = null;

    saveState();
    ensureActiveGroupsOpen();
    renderAll();

    if (activeModal && activeModal.kind === "dsa" && activeModal.id === problemId) {
      renderDsaModal(problemId);
    }

    const label = rating === "hard"
      ? `Logged! Rewrite #${prob.num} tomorrow (1d).`
      : `Nice! #${prob.num} scheduled for rewrite in ${intervalDays} days (${nextReview}).`;
    showToast(label);
    checkAndCelebrate(beforeRank, beforeTrifecta, rating === "easy" ? "normal" : "subtle");
  }

  function renderDsaStats() {
    const total = ALL_DSA.length;
    const solved = ALL_DSA.filter((p) => (getDsaRecord(p.id)?.reps || 0) > 0).length;
    const due = getDsaDueList().length;
    const mastered = ALL_DSA.filter((p) => getDsaStatus(p.id) === "mastered").length;
    const doneToday = state.dsa.dates[todayStr()] || 0;
    const streak = computeDsaStreak();
    const pct = total ? Math.round((solved / total) * 100) : 0;

    document.getElementById("dsaSolvedCount").textContent = `${solved} / ${total} solved`;
    document.getElementById("dsaSolvedPct").textContent = `${pct}%`;
    document.getElementById("dsaOverallBar").style.width = `${pct}%`;
    document.getElementById("dsaStreakLabel").textContent = `${streak}-day streak`;

    document.getElementById("dsaDueVal").textContent = String(due);
    document.getElementById("dsaDueBar").style.width = `${total ? Math.min(100, Math.round((due / Math.max(1, solved)) * 100)) : 0}%`;

    document.getElementById("dsaMasteredVal").textContent = `${mastered}/${total}`;
    document.getElementById("dsaMasteredBar").style.width = `${total ? Math.round((mastered / total) * 100) : 0}%`;

    document.getElementById("dsaTodayVal").textContent = String(doneToday);
    document.getElementById("dsaTodayBar").style.width = `${Math.min(100, doneToday * 100)}%`;

    const allPill = document.getElementById("dsaAllFilterPill");
    if (allPill) allPill.textContent = `All (${total})`;

    // Update top tab badge (highlight due rewrites!)
    const tabBadge = document.getElementById("tabDsaBadge");
    if (due > 0) {
      tabBadge.textContent = `${due} due`;
      tabBadge.classList.add("has-due");
    } else {
      tabBadge.textContent = `${solved}/${total}`;
      tabBadge.classList.remove("has-due");
    }
  }

  function renderDsaTodayCard() {
    const card = document.getElementById("dsaTodayCard");
    const target = getTodayDsaTarget();
    if (!target) return;

    const p = target.problem;
    const rec = getDsaRecord(p.id);
    const today = todayStr();
    const doneToday = state.dsa.dates[today] || 0;
    const isRewrite = target.mode === "rewrite";
    const dueList = getDsaDueList();
    const nextNew = getDsaNextNew();

    card.classList.toggle("is-rewrite", isRewrite);

    const daysAgo = rec && rec.lastSolved ? daysBetween(rec.lastSolved, today) : null;
    const tagText = isRewrite
      ? `REWRITE FROM SCRATCH · ANTI-DECAY (${dueList.length} DUE)`
      : (target.mode === "bonus"
          ? `ALL ${ALL_DSA.length} SOLVED · BONUS REWRITE`
          : `TODAY'S NEW PROBLEM · #${p.globalIndex} OF ${ALL_DSA.length}`);

    const bannerHtml = doneToday > 0
      ? `<div class="today-banner">
           <span>✓ Today's 20-min DSA goal hit (${doneToday} logged today) — keep pushing or stop here!</span>
         </div>`
      : "";

    const rewriteContext = isRewrite
      ? `Last solved <strong>${daysAgo === 0 ? "today" : (daysAgo === 1 ? "yesterday" : `${daysAgo} days ago`)}</strong> (${rec.reps} rep${rec.reps === 1 ? "" : "s"}). <strong>Don't look at your old submission!</strong> Clear the LeetCode editor and rewrite it cleanly from memory in 15–20 minutes.`
      : `${escapeHtml(p.why)}`;

    const diffBadge = p.difficulty === "Easy"
      ? `<span class="badge badge-easy">Easy</span>`
      : `<span class="badge badge-medium">Medium</span>`;

    const switchBtn = isRewrite && nextNew
      ? `<button class="btn btn-ghost btn-sm" type="button" id="dsaSwitchNewBtn">Do New Instead (#${nextNew.num})</button>`
      : (!isRewrite && dueList.length > 0
          ? `<button class="btn btn-ghost btn-sm" type="button" id="dsaSwitchDueBtn">Back to Due Rewrite (${dueList.length})</button>`
          : "");

    card.innerHTML = `
      ${bannerHtml}
      <div class="hero-eyebrow-row">
        <span class="next-tag ${isRewrite ? "rewrite-tag" : ""}">${tagText}</span>
        <span class="hero-step-meta">Pattern ${p.patternNumber}: ${escapeHtml(p.patternTitle)}</span>
      </div>
      <div class="badge-row">
        ${diffBadge}
        <span class="badge badge-time">LC #${p.num}</span>
        <span class="badge badge-time">${escapeHtml(p.complexity)}</span>
      </div>
      <h2 class="hero-title">#${p.num} · ${escapeHtml(p.title)}</h2>
      <p class="hero-intro">${rewriteContext}</p>

      <details class="hint-box">
        <summary>
          <span>Stuck after 15 mins? Tap for 1-line Pattern Invariant Hint</span>
          <span class="muted-hint">No code spoilers</span>
        </summary>
        <p>${escapeHtml(p.hint)}</p>
      </details>

      <div class="hero-actions">
        <a class="btn btn-primary" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Open on LeetCode ↗</a>
        <button class="btn btn-tutor" type="button" id="dsaCopyTutorBtn" title="Copy a Socratic DSA tutor prompt (visual trace + warmups, zero solution spoilers)">✦ Copy Tutor Prompt</button>
        <button class="btn btn-secondary" type="button" id="dsaOpenDetailBtn">Notes &amp; History</button>
        ${switchBtn}
      </div>

      <div class="rating-section">
        <div class="rating-label">Finished? Rate your recall to schedule the next rewrite:</div>
        <div class="rating-grid">
          <button class="rate-btn hard" type="button" data-dsa-rate="hard" data-dsa-id="${escapeHtml(p.id)}">
            <strong>Need Rewrite</strong>
            <span>Struggled / peeked → 1d</span>
          </button>
          <button class="rate-btn good" type="button" data-dsa-rate="good" data-dsa-id="${escapeHtml(p.id)}">
            <strong>Solved w/ Effort</strong>
            <span>Got it slowly → 4d</span>
          </button>
          <button class="rate-btn easy" type="button" data-dsa-rate="easy" data-dsa-id="${escapeHtml(p.id)}">
            <strong>Solved Cold ✓</strong>
            <span>Clean &amp; fast → 7d→30d</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById("dsaOpenDetailBtn")?.addEventListener("click", () => openDsaModal(p.id));
    document.getElementById("dsaCopyTutorBtn")?.addEventListener("click", () => {
      copyTextToClipboard(buildDsaTutorPrompt(p), `Copied Socratic DSA Tutor Prompt for #${p.num} (no spoilers)!`);
    });
    document.getElementById("dsaSwitchNewBtn")?.addEventListener("click", () => {
      if (nextNew) {
        dsaFocusOverrideId = nextNew.id;
        renderDsaTodayCard();
      }
    });
    document.getElementById("dsaSwitchDueBtn")?.addEventListener("click", () => {
      dsaFocusOverrideId = null;
      renderDsaTodayCard();
    });
    card.querySelectorAll("[data-dsa-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recordDsaAttempt(btn.getAttribute("data-dsa-id"), btn.getAttribute("data-dsa-rate"));
      });
    });
  }

  function dsaMatchesFilter(prob) {
    const st = getDsaStatus(prob.id);
    if (dsaFilter === "due" && st !== "due") return false;
    if (dsaFilter === "unsolved" && st !== "unsolved") return false;
    if (dsaFilter === "learning" && st !== "learning") return false;
    if (dsaFilter === "mastered" && st !== "mastered") return false;

    if (dsaSearch.trim()) {
      const q = dsaSearch.trim().toLowerCase();
      const hay = `#${prob.num} ${prob.title} ${prob.difficulty} ${prob.patternTitle} ${prob.why} ${prob.hint}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderDsaPatterns() {
    const container = document.getElementById("dsaPatternsContainer");
    const target = getTodayDsaTarget();
    const targetId = target ? target.problem.id : null;
    const isFiltering = dsaFilter !== "all" || dsaSearch.trim().length > 0;
    const today = todayStr();

    let visibleCount = 0;
    const htmlParts = [];

    DSA_PATTERNS.forEach((pat) => {
      const probs = ALL_DSA.filter((p) => p.patternId === pat.id);
      const filtered = probs.filter(dsaMatchesFilter);
      if (isFiltering && filtered.length === 0) return;

      visibleCount++;
      const solvedInPat = probs.filter((p) => (getDsaRecord(p.id)?.reps || 0) > 0).length;
      const dueInPat = probs.filter((p) => getDsaStatus(p.id) === "due").length;
      const pct = Math.round((solvedInPat / probs.length) * 100);
      const isOpen = isFiltering || openPatterns.has(pat.id);
      const isActivePat = target && target.problem.patternId === pat.id;

      const rowsHtml = filtered.map((p) => {
        const rec = getDsaRecord(p.id);
        const st = getDsaStatus(p.id);
        const isTarget = p.id === targetId;
        const hasNote = Boolean((rec?.note || "").trim());

        let dotClass = "";
        let dotChar = "";
        let statusBadge = "";
        if (st === "mastered") {
          dotClass = "mastered";
          dotChar = "✓";
          const daysLeft = daysBetween(today, rec.nextReview);
          statusBadge = `<span class="badge badge-mastered">Mastered · next ${daysLeft}d</span>`;
        } else if (st === "due") {
          dotClass = "due";
          dotChar = "↻";
          statusBadge = `<span class="badge badge-due">Rewrite Due</span>`;
        } else if (st === "learning") {
          dotClass = "learning";
          dotChar = String(rec.reps);
          const daysLeft = daysBetween(today, rec.nextReview);
          statusBadge = `<span class="badge badge-review">Rewrite in ${daysLeft}d</span>`;
        }

        const diffBadge = p.difficulty === "Easy"
          ? `<span class="badge badge-easy">Easy</span>`
          : `<span class="badge badge-medium">Medium</span>`;

        return `
          <div class="step-row ${isTarget ? "is-next" : ""}">
            <button class="dsa-status-dot ${dotClass}" type="button" data-dsa-open="${escapeHtml(p.id)}" title="Open & rate ${escapeHtml(p.title)}">
              ${dotChar}
            </button>
            <div class="step-main" data-dsa-open="${escapeHtml(p.id)}">
              <div class="step-title-line">
                <span class="step-code">#${p.num}</span>
                <span class="step-title">${escapeHtml(p.title)}</span>
              </div>
              <div class="step-meta">
                ${diffBadge}
                ${statusBadge}
                ${rec?.reps ? `<span class="badge badge-time">${rec.reps} rep${rec.reps === 1 ? "" : "s"}</span>` : ""}
                ${hasNote ? `<span class="note-indicator">✎ Note</span>` : ""}
              </div>
            </div>
            <a class="btn btn-ghost btn-sm step-open-btn" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Solve ↗</a>
          </div>
        `;
      }).join("");

      htmlParts.push(`
        <article class="module-card ${isOpen ? "open" : ""} ${isActivePat ? "is-active-module" : ""}">
          <button class="module-header" type="button" data-dsa-toggle-pat="${escapeHtml(pat.id)}" aria-expanded="${isOpen}">
            <div>
              <div class="module-phase">Pattern ${pat.number} of ${DSA_PATTERNS.length}${dueInPat ? ` · ${dueInPat} due rewrite` : ""}</div>
              <h3 class="module-title">${escapeHtml(pat.title)}</h3>
              <p class="module-subtitle">${escapeHtml(pat.subtitle)}</p>
            </div>
            <div class="module-right">
              <span class="module-count">${solvedInPat}/${probs.length}</span>
              <span class="chevron" aria-hidden="true">▼</span>
            </div>
          </button>
          <div class="module-progress-bar">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
          ${isOpen ? `<div class="module-body">${pat.mentalModel ? `<div class="pattern-mental-model"><strong>Mental Model:</strong> ${escapeHtml(pat.mentalModel)}</div>` : ""}${rowsHtml}</div>` : ""}
        </article>
      `);
    });

    container.innerHTML = visibleCount === 0
      ? `<div class="empty-state"><p><strong>No matching DSA problems.</strong></p><p>Try clearing your filter or search.</p></div>`
      : htmlParts.join("");
  }

  // =========================================================================
  // INTERVIEW DEFENSE ARENA — ACTIVE RECALL & SPACED REPETITION ENGINE
  // =========================================================================
  function getIqRecord(id) {
    return (state.interview && state.interview.items && state.interview.items[id]) || null;
  }

  function getIqStatus(id) {
    const rec = getIqRecord(id);
    if (!rec || !rec.reps) return "unseen";
    const today = todayStr();
    if (rec.nextReview && rec.nextReview <= today) return "due";
    if (rec.level >= 3) return "mastered";
    return "learning";
  }

  function getIqDueList() {
    const today = todayStr();
    return ALL_IQ
      .filter((q) => {
        const rec = getIqRecord(q.id);
        return rec && rec.reps > 0 && rec.nextReview && rec.nextReview <= today;
      })
      .sort((a, b) => {
        const ra = getIqRecord(a.id);
        const rb = getIqRecord(b.id);
        return (ra.nextReview || "").localeCompare(rb.nextReview || "");
      });
  }

  function getIqNextNew() {
    return ALL_IQ.find((q) => !getIqRecord(q.id) || !getIqRecord(q.id).reps) || null;
  }

  function getTodayIqTarget() {
    if (iqFocusOverrideId) {
      const custom = ALL_IQ.find((q) => q.id === iqFocusOverrideId);
      if (custom) {
        const st = getIqStatus(custom.id);
        return { mode: st === "due" ? "review" : (st === "unseen" ? "new" : "revisit"), question: custom };
      }
    }
    const due = getIqDueList();
    if (due.length > 0) return { mode: "review", question: due[0], dueCount: due.length };
    const nextNew = getIqNextNew();
    if (nextNew) return { mode: "new", question: nextNew, dueCount: 0 };

    const upcoming = [...ALL_IQ].sort((a, b) => {
      const ra = getIqRecord(a.id);
      const rb = getIqRecord(b.id);
      return (ra?.nextReview || "9999").localeCompare(rb?.nextReview || "9999");
    });
    return upcoming.length ? { mode: "bonus", question: upcoming[0], dueCount: 0 } : null;
  }

  function computeIqStreak() {
    const dates = (state.interview && state.interview.dates) || {};
    const today = todayStr();
    let streak = 0;
    let cursor = dates[today] > 0 ? today : addDays(today, -1);
    while (dates[cursor] > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function formatTimer(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function stopIqTimer() {
    if (iqTimerInterval) {
      clearInterval(iqTimerInterval);
      iqTimerInterval = null;
    }
    iqTimerRunning = false;
  }

  function resetIqTimer(updateDom = true) {
    stopIqTimer();
    iqTimerSeconds = 120;
    if (updateDom) updateIqTimerDom();
  }

  function updateIqTimerDom() {
    const disp = document.getElementById("iqTimerDisplay");
    const btn = document.getElementById("iqTimerToggleBtn");
    if (disp) {
      disp.textContent = formatTimer(iqTimerSeconds);
      disp.classList.toggle("is-low", iqTimerSeconds <= 20 && iqTimerSeconds > 0);
      disp.classList.toggle("is-done", iqTimerSeconds === 0);
    }
    if (btn) {
      btn.textContent = iqTimerRunning ? "Pause" : (iqTimerSeconds === 0 ? "Restart 2:00" : (iqTimerSeconds < 120 ? "Resume" : "Start 2:00 Timer"));
    }
  }

  function toggleIqTimer() {
    if (iqTimerRunning) {
      stopIqTimer();
      updateIqTimerDom();
      return;
    }
    if (iqTimerSeconds <= 0) iqTimerSeconds = 120;
    iqTimerRunning = true;
    updateIqTimerDom();
    iqTimerInterval = setInterval(() => {
      iqTimerSeconds = Math.max(0, iqTimerSeconds - 1);
      updateIqTimerDom();
      if (iqTimerSeconds === 0) {
        stopIqTimer();
        updateIqTimerDom();
        showToast("Time's up! Now reveal the Senior Rubric and grade honestly.");
      }
    }, 1000);
  }

  function recordIqAttempt(questionId, rating) {
    const q = ALL_IQ.find((item) => item.id === questionId);
    if (!q) return;

    const beforeRank = computeXpAndRank().rank.tier;
    const beforeTrifecta = computeDailyTrifecta().allDone;

    const today = todayStr();
    const prev = state.interview.items[questionId] || { reps: 0, level: 0, note: "" };
    let nextLevel = prev.level || 0;
    let intervalDays = 1;

    if (rating === "hard") {
      nextLevel = 0;
      intervalDays = 1;
    } else if (rating === "good") {
      nextLevel = Math.min(Math.max(nextLevel, 1), 2);
      intervalDays = nextLevel === 1 ? 4 : 7;
    } else if (rating === "easy") {
      nextLevel = Math.min((prev.reps > 0 ? nextLevel + 1 : 2), COLD_INTERVALS.length);
      intervalDays = COLD_INTERVALS[Math.min(nextLevel - 1, COLD_INTERVALS.length - 1)];
    }

    const nextReview = addDays(today, intervalDays);
    state.interview.items[questionId] = {
      reps: (prev.reps || 0) + 1,
      level: nextLevel,
      lastPracticed: today,
      nextReview,
      lastRating: rating,
      note: prev.note || ""
    };

    state.interview.dates[today] = (state.interview.dates[today] || 0) + 1;
    iqFocusOverrideId = null;
    iqRevealedId = null;
    resetIqTimer(false);

    saveState();
    ensureActiveGroupsOpen();
    renderAll();

    const msg = rating === "hard"
      ? `Logged! Q${q.globalIndex} returns tomorrow (1d) so you lock it in.`
      : `Solid defense! Q${q.globalIndex} scheduled for review in ${intervalDays} days (${nextReview}).`;
    showToast(msg);
    checkAndCelebrate(beforeRank, beforeTrifecta, rating === "easy" ? "normal" : "subtle");
  }

  function renderIqStats() {
    const total = ALL_IQ.length;
    const practiced = ALL_IQ.filter((q) => (getIqRecord(q.id)?.reps || 0) > 0).length;
    const due = getIqDueList().length;
    const mastered = ALL_IQ.filter((q) => getIqStatus(q.id) === "mastered").length;
    const doneToday = (state.interview && state.interview.dates && state.interview.dates[todayStr()]) || 0;
    const streak = computeIqStreak();
    const pct = total ? Math.round((practiced / total) * 100) : 0;

    const countEl = document.getElementById("iqPracticedCount");
    if (!countEl) return;
    countEl.textContent = `${practiced} / ${total} defended`;
    document.getElementById("iqPracticedPct").textContent = `${pct}%`;
    document.getElementById("iqOverallBar").style.width = `${pct}%`;
    document.getElementById("iqStreakLabel").textContent = `${streak}-day streak`;

    document.getElementById("iqDueVal").textContent = String(due);
    document.getElementById("iqDueBar").style.width = `${total ? Math.min(100, Math.round((due / Math.max(1, practiced)) * 100)) : 0}%`;

    document.getElementById("iqMasteredVal").textContent = `${mastered}/${total}`;
    document.getElementById("iqMasteredBar").style.width = `${total ? Math.round((mastered / total) * 100) : 0}%`;

    document.getElementById("iqTodayVal").textContent = String(doneToday);
    document.getElementById("iqTodayBar").style.width = `${Math.min(100, doneToday * 50)}%`;

    const allPill = document.getElementById("iqAllFilterPill");
    if (allPill) allPill.textContent = `All (${total})`;

    const tabBadge = document.getElementById("tabInterviewBadge");
    if (tabBadge) {
      if (due > 0) {
        tabBadge.textContent = `${due} due`;
        tabBadge.classList.add("has-due");
      } else {
        tabBadge.textContent = `${practiced}/${total}`;
        tabBadge.classList.remove("has-due");
      }
    }
  }

  function renderIqTodayCard() {
    const card = document.getElementById("iqTodayCard");
    if (!card) return;
    const target = getTodayIqTarget();
    if (!target) return;

    const q = target.question;
    const rec = getIqRecord(q.id);
    const today = todayStr();
    const doneToday = (state.interview && state.interview.dates && state.interview.dates[today]) || 0;
    const isReview = target.mode === "review";
    const isRevealed = iqRevealedId === q.id;
    const dueList = getIqDueList();
    const nextNew = getIqNextNew();

    card.classList.toggle("is-rewrite", isReview);

    const tagText = isReview
      ? `DUE ORAL DEFENSE · (${dueList.length} DUE)`
      : (target.mode === "bonus"
          ? `ALL ${ALL_IQ.length} DEFENDED · BONUS REVIEW`
          : `INTERVIEW DEFENSE · Q${q.globalIndex} OF ${ALL_IQ.length}`);

    const bannerHtml = doneToday > 0
      ? `<div class="today-banner">
           <span>✓ ${doneToday} interview defense${doneToday === 1 ? "" : "s"} logged today — sharp engineers defend out loud daily!</span>
         </div>`
      : "";

    const diffBadge = q.difficulty === "Senior"
      ? `<span class="badge badge-medium">Senior Depth</span>`
      : `<span class="badge badge-easy">Core Interview</span>`;

    const switchBtn = isReview && nextNew
      ? `<button class="btn btn-ghost btn-sm" type="button" id="iqSwitchNewBtn">Try New (Q${nextNew.globalIndex})</button>`
      : (!isReview && dueList.length > 0
          ? `<button class="btn btn-ghost btn-sm" type="button" id="iqSwitchDueBtn">Back to Due (${dueList.length})</button>`
          : "");

    const rubricSection = isRevealed
      ? `
        <div class="iq-rubric-box">
          <div class="section-heading" style="color: var(--emerald); margin-bottom: 8px;">Senior Engineer Rubric — Did You Hit These Points?</div>
          <ul class="iq-rubric-list">
            ${(q.rubric || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
          </ul>
          <div class="iq-model-answer">
            <strong>Model 60-Second Answer:</strong> ${escapeHtml(q.modelAnswer)}
          </div>
          <div class="iq-followup">
            <strong>Bonus Interviewer Follow-Up:</strong> ${escapeHtml(q.followUp)}
          </div>
        </div>

        <div class="rating-section">
          <div class="rating-label">Grade your recall honestly to schedule the next defense:</div>
          <div class="rating-grid">
            <button class="rate-btn hard" type="button" data-iq-rate="hard" data-iq-id="${escapeHtml(q.id)}">
              <strong>Blanked</strong>
              <span>Forgot / peeked → 1d</span>
            </button>
            <button class="rate-btn good" type="button" data-iq-rate="good" data-iq-id="${escapeHtml(q.id)}">
              <strong>Fuzzy</strong>
              <span>Missed 1 key point → 4d</span>
            </button>
            <button class="rate-btn easy" type="button" data-iq-rate="easy" data-iq-id="${escapeHtml(q.id)}">
              <strong>Nailed Cold ✓</strong>
              <span>Hit all points → 7d→30d</span>
            </button>
          </div>
        </div>
      `
      : "";

    card.innerHTML = `
      ${bannerHtml}
      <div class="hero-eyebrow-row">
        <span class="next-tag ${isReview ? "rewrite-tag" : ""}">${tagText}</span>
        <span class="hero-step-meta">Module ${q.module}: ${escapeHtml(q.topic)}</span>
      </div>
      <div class="badge-row">
        ${diffBadge}
        <span class="badge badge-time">Module ${q.module}</span>
        ${rec?.reps ? `<span class="badge badge-time">${rec.reps} rep${rec.reps === 1 ? "" : "s"}</span>` : ""}
      </div>

      <h2 class="hero-title">${escapeHtml(q.question)}</h2>

      <div class="iq-timer-bar">
        <div class="iq-timer-left">
          <span class="iq-timer-label">2-Min Defense Timer</span>
          <span class="iq-timer-display" id="iqTimerDisplay">${formatTimer(iqTimerSeconds)}</span>
        </div>
        <div class="iq-timer-actions">
          <button class="btn btn-secondary btn-sm" type="button" id="iqTimerToggleBtn">${iqTimerRunning ? "Pause" : "Start 2:00 Timer"}</button>
          <button class="btn btn-ghost btn-sm" type="button" id="iqTimerResetBtn">Reset</button>
        </div>
      </div>

      <div class="section-block" style="margin-top: 12px; margin-bottom: 14px;">
        <label class="field-label" for="iqDraftInput">Step 1: Speak out loud or jot 3 bullet points BEFORE peeking (Auto-saved)</label>
        <textarea id="iqDraftInput" class="notes-textarea" rows="3" placeholder="Type your rough explanation or key math/architecture points from memory...">${escapeHtml(rec?.note || "")}</textarea>
      </div>

      <div class="hero-actions">
        <button class="btn ${isRevealed ? "btn-secondary" : "btn-primary"}" type="button" id="iqToggleRevealBtn">
          ${isRevealed ? "Hide Rubric & Model Answer" : "Reveal Senior Rubric & Answer →"}
        </button>
        <button class="btn btn-tutor" type="button" id="iqCopyCoachBtn" title="Copy a mock-interviewer prompt to practice this question + follow-up with Claude/ChatGPT">✦ Mock Interview Prompt</button>
        ${switchBtn}
      </div>

      ${rubricSection}
    `;

    updateIqTimerDom();

    document.getElementById("iqTimerToggleBtn")?.addEventListener("click", toggleIqTimer);
    document.getElementById("iqTimerResetBtn")?.addEventListener("click", () => resetIqTimer(true));
    document.getElementById("iqToggleRevealBtn")?.addEventListener("click", () => {
      if (iqRevealedId === q.id) {
        iqRevealedId = null;
      } else {
        iqRevealedId = q.id;
        stopIqTimer();
      }
      renderIqTodayCard();
    });
    document.getElementById("iqCopyCoachBtn")?.addEventListener("click", () => {
      copyTextToClipboard(buildInterviewCoachPrompt(q), `Copied Mock Interview Prompt for Q${q.globalIndex}!`);
    });
    document.getElementById("iqSwitchNewBtn")?.addEventListener("click", () => {
      if (nextNew) {
        iqFocusOverrideId = nextNew.id;
        iqRevealedId = null;
        resetIqTimer(false);
        renderIqTodayCard();
        renderIqModules();
      }
    });
    document.getElementById("iqSwitchDueBtn")?.addEventListener("click", () => {
      iqFocusOverrideId = null;
      iqRevealedId = null;
      resetIqTimer(false);
      renderIqTodayCard();
      renderIqModules();
    });

    const draftEl = document.getElementById("iqDraftInput");
    draftEl?.addEventListener("input", () => {
      if (!state.interview.items[q.id]) state.interview.items[q.id] = { reps: 0, level: 0, note: "" };
      state.interview.items[q.id].note = draftEl.value;
      saveState();
    });

    card.querySelectorAll("[data-iq-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recordIqAttempt(btn.getAttribute("data-iq-id"), btn.getAttribute("data-iq-rate"));
      });
    });
  }

  function iqMatchesFilter(q) {
    const st = getIqStatus(q.id);
    if (iqFilter === "due" && st !== "due") return false;
    if (iqFilter === "mastered" && st !== "mastered") return false;
    if (iqFilter.startsWith("mod-")) {
      const mNum = Number(iqFilter.slice(4));
      if (q.module !== mNum) return false;
    }

    if (iqSearch.trim()) {
      const term = iqSearch.trim().toLowerCase();
      const hay = [q.topic, q.question, q.modelAnswer, q.followUp, ...(q.rubric || [])].join(" ").toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  }

  function renderIqModules() {
    const container = document.getElementById("iqListContainer");
    if (!container) return;
    const target = getTodayIqTarget();
    const targetId = target ? target.question.id : null;
    const isFiltering = iqFilter !== "all" || iqSearch.trim().length > 0;
    const today = todayStr();

    let visibleCount = 0;
    const htmlParts = [];

    IQ_MODULES.forEach((mod) => {
      const modQs = ALL_IQ.filter((q) => q.module === mod.num);
      const filtered = modQs.filter(iqMatchesFilter);
      if (isFiltering && filtered.length === 0) return;

      visibleCount++;
      const practicedInMod = modQs.filter((q) => (getIqRecord(q.id)?.reps || 0) > 0).length;
      const dueInMod = modQs.filter((q) => getIqStatus(q.id) === "due").length;
      const pct = modQs.length ? Math.round((practicedInMod / modQs.length) * 100) : 0;
      const isOpen = isFiltering || openIqModules.has(mod.num);
      const isActiveMod = target && target.question.module === mod.num;

      const rowsHtml = filtered.map((q) => {
        const rec = getIqRecord(q.id);
        const st = getIqStatus(q.id);
        const isTarget = q.id === targetId;
        const hasNote = Boolean((rec?.note || "").trim());

        let dotClass = "";
        let dotChar = "";
        let statusBadge = "";
        if (st === "mastered") {
          dotClass = "mastered";
          dotChar = "✓";
          const daysLeft = daysBetween(today, rec.nextReview);
          statusBadge = `<span class="badge badge-mastered">Nailed · next ${daysLeft}d</span>`;
        } else if (st === "due") {
          dotClass = "due";
          dotChar = "↻";
          statusBadge = `<span class="badge badge-due">Due Review</span>`;
        } else if (st === "learning") {
          dotClass = "learning";
          dotChar = String(rec.reps);
          const daysLeft = daysBetween(today, rec.nextReview);
          statusBadge = `<span class="badge badge-review">Review in ${daysLeft}d</span>`;
        }

        const diffBadge = q.difficulty === "Senior"
          ? `<span class="badge badge-medium">Senior</span>`
          : `<span class="badge badge-easy">Core</span>`;

        return `
          <div class="step-row ${isTarget ? "is-next" : ""}">
            <button class="dsa-status-dot ${dotClass}" type="button" data-iq-select="${escapeHtml(q.id)}" title="Practice Q${q.globalIndex}">
              ${dotChar}
            </button>
            <div class="step-main" data-iq-select="${escapeHtml(q.id)}">
              <div class="step-title-line">
                <span class="step-code">Q${q.globalIndex}</span>
                <span class="step-title">${escapeHtml(q.question)}</span>
              </div>
              <div class="step-meta">
                ${diffBadge}
                ${statusBadge}
                ${rec?.reps ? `<span class="badge badge-time">${rec.reps} rep${rec.reps === 1 ? "" : "s"}</span>` : ""}
                ${hasNote ? `<span class="note-indicator">✎ Draft</span>` : ""}
              </div>
            </div>
            <button class="btn btn-ghost btn-sm step-open-btn" type="button" data-iq-select="${escapeHtml(q.id)}">Defend</button>
          </div>
        `;
      }).join("");

      htmlParts.push(`
        <article class="module-card ${isOpen ? "open" : ""} ${isActiveMod ? "is-active-module" : ""}">
          <button class="module-header" type="button" data-iq-toggle-mod="${mod.num}" aria-expanded="${isOpen}">
            <div>
              <div class="module-phase">Module ${mod.num} Defense${dueInMod ? ` · ${dueInMod} due` : ""}</div>
              <h3 class="module-title">${escapeHtml(mod.title)}</h3>
              <p class="module-subtitle">${escapeHtml(mod.subtitle)}</p>
            </div>
            <div class="module-right">
              <span class="module-count">${practicedInMod}/${modQs.length}</span>
              <span class="chevron" aria-hidden="true">▼</span>
            </div>
          </button>
          <div class="module-progress-bar">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
          ${isOpen ? `<div class="module-body">${rowsHtml}</div>` : ""}
        </article>
      `);
    });

    container.innerHTML = visibleCount === 0
      ? `<div class="empty-state"><p><strong>No matching interview questions.</strong></p><p>Try clearing your filter or search.</p></div>`
      : htmlParts.join("");
  }

  // =========================================================================
  // PASS #2: 15-MINUTE BLANK-FILE CORE REWRITES
  // =========================================================================
  function getRewriteRecord(id) {
    return (state.rewrites && state.rewrites[id]) || { reps: 0, lastDone: null };
  }

  function buildRewritePrompt(drill) {
    return [
      `Act as my strict, supportive interviewer for a **15-minute blank-file rewrite drill** (Pass #2 cold recall).`,
      ``,
      `## Target Function`,
      `- **${drill.lab} — \`${drill.name}\`** (from \`${drill.file}\`)`,
      `- **Core idea:** ${drill.focus}`,
      `- **Concrete toy test case:** \`${drill.toyExample}\``,
      ``,
      `## Rules (DO NOT VIOLATE)`,
      `1. Do NOT write or show me the solution code! I am rewriting this from a blank file without peeking.`,
      `2. Start by confirming only the exact function signature + that 1 concrete \`input → output\` test case, then wait for my rough draft.`,
      `3. If I get stuck, give ONLY a 1-line invariant hint (never a code block).`,
      `4. After I paste my draft, review it like a senior interviewer: check edge cases, shapes, and ask me 1 quick "why?" question.`,
      ``,
      `Give me the prompt to start my blank-file draft now.`
    ].join("\n");
  }

  function logCoreRewrite(id) {
    const drill = CORE_REWRITES.find((d) => d.id === id);
    if (!drill) return;
    if (!state.rewrites || typeof state.rewrites !== "object") state.rewrites = {};
    const beforeRank = computeXpAndRank().rank.tier;
    const beforeTrifecta = computeDailyTrifecta().allDone;
    const prev = getRewriteRecord(id);
    const nextReps = (prev.reps || 0) + 1;
    state.rewrites[id] = { reps: nextReps, lastDone: todayStr() };
    saveState();
    renderAll();
    checkAndCelebrate(beforeRank, beforeTrifecta, nextReps === 1 ? "normal" : "subtle");
    showToast(`Logged cold rewrite #${nextReps}: ${drill.name} (+20 XP)!`);
  }

  function renderCoreRewrites() {
    const listEl = document.getElementById("coreRewritesList");
    const badgeEl = document.getElementById("rewritesSummaryBadge");
    if (!listEl) return;
    const doneCount = CORE_REWRITES.filter((d) => getRewriteRecord(d.id).reps > 0).length;
    if (badgeEl) badgeEl.textContent = `${doneCount}/${CORE_REWRITES.length} cold`;

    listEl.innerHTML = CORE_REWRITES.map((d) => {
      const rec = getRewriteRecord(d.id);
      const isDoneRw = rec.reps > 0;
      const meta = isDoneRw
        ? `${rec.reps} cold rep${rec.reps === 1 ? "" : "s"} · last ${escapeHtml(rec.lastDone)}`
        : escapeHtml(d.file);
      return `
        <div class="rewrite-row ${isDoneRw ? "is-done" : ""}">
          <div class="rewrite-main">
            <div class="rewrite-title">
              <span class="badge badge-time">${escapeHtml(d.lab)}</span>
              <code>${escapeHtml(d.name)}</code>
            </div>
            <div class="rewrite-meta">${escapeHtml(d.focus)} · <span class="mono-val">${meta}</span></div>
          </div>
          <div class="rewrite-actions">
            <button class="btn btn-tutor btn-sm" type="button" data-rw-prompt="${escapeHtml(d.id)}" title="Copy blank-file rewrite prompt (no spoilers)">✦ Prompt</button>
            <button class="btn ${isDoneRw ? "btn-secondary" : "btn-success"} btn-sm" type="button" data-rw-log="${escapeHtml(d.id)}">${isDoneRw ? "+1 Rep" : "✓ Did Cold"}</button>
          </div>
        </div>
      `;
    }).join("");
  }

  // =========================================================================
  // STUDIO MOMENTUM: ENGINEER RANK, DAILY TRIFECTA, 12-WEEK HEATMAP & ROADMAP
  // =========================================================================
  function computeXpAndRank() {
    let xp = 0;
    ALL_STEPS.forEach((s) => {
      if (isDone(s.id)) xp += s.type === "build" ? 80 : 25;
    });
    ALL_DSA.forEach((p) => {
      const rec = getDsaRecord(p.id);
      if (rec && rec.reps > 0) {
        xp += Math.min(rec.reps, 4) * 15;
        if (rec.level >= 3) xp += 25;
      }
    });
    ALL_IQ.forEach((q) => {
      const rec = getIqRecord(q.id);
      if (rec && rec.reps > 0) {
        xp += Math.min(rec.reps, 4) * 15;
        if (rec.level >= 3) xp += 25;
      }
    });
    CORE_REWRITES.forEach((d) => {
      const rec = getRewriteRecord(d.id);
      if (rec && rec.reps > 0) {
        xp += Math.min(rec.reps, 3) * 20;
      }
    });

    let idx = 0;
    for (let i = 0; i < ENGINEER_RANKS.length; i++) {
      if (xp >= ENGINEER_RANKS[i].minXp) idx = i;
    }
    const rank = ENGINEER_RANKS[idx];
    const nextRank = ENGINEER_RANKS[idx + 1] || null;
    const progressPct = nextRank
      ? Math.min(100, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100))
      : 100;

    return { xp, rank, nextRank, progressPct };
  }

  function buildActivityMap() {
    const map = {}; // { "YYYY-MM-DD": { ai, dsa, iq, total } }
    const bump = (dateStr, key, amount = 1) => {
      if (!dateStr || amount <= 0) return;
      if (!map[dateStr]) map[dateStr] = { ai: 0, dsa: 0, iq: 0, total: 0 };
      map[dateStr][key] += amount;
      map[dateStr].total += amount;
    };

    Object.values(state.completed || {}).forEach((iso) => {
      const d = isoToLocalDateStr(iso);
      if (d) bump(d, "ai", 1);
    });
    Object.entries((state.dsa && state.dsa.dates) || {}).forEach(([d, count]) => {
      bump(d, "dsa", Number(count || 0));
    });
    Object.entries((state.interview && state.interview.dates) || {}).forEach(([d, count]) => {
      bump(d, "iq", Number(count || 0));
    });
    Object.values(state.rewrites || {}).forEach((rec) => {
      if (rec && rec.lastDone && rec.reps > 0) bump(rec.lastDone, "ai", 1);
    });
    return map;
  }

  function computeGlobalStreak(actMap) {
    const today = todayStr();
    let streak = 0;
    let cursor = (actMap[today] && actMap[today].total > 0) ? today : addDays(today, -1);
    while (actMap[cursor] && actMap[cursor].total > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function computeDailyTrifecta(actMapInput) {
    const actMap = actMapInput || buildActivityMap();
    const t = actMap[todayStr()] || { ai: 0, dsa: 0, iq: 0, total: 0 };
    const ai = t.ai > 0;
    const dsa = t.dsa > 0;
    const iq = t.iq > 0;
    const count = (ai ? 1 : 0) + (dsa ? 1 : 0) + (iq ? 1 : 0);
    return { ai, dsa, iq, count, allDone: count === 3 };
  }

  function renderStudioSidebar() {
    const { xp, rank, nextRank, progressPct } = computeXpAndRank();
    const actMap = buildActivityMap();
    const streak = computeGlobalStreak(actMap);
    const tri = computeDailyTrifecta(actMap);

    // Topbar Rank Pill + Sidebar Rank Card
    const topRank = document.getElementById("topbarRankText");
    if (topRank) topRank.textContent = `${rank.tier} · ${xp} XP`;

    const tierEl = document.getElementById("rankTierBadge");
    if (tierEl) tierEl.textContent = rank.tier;
    const titleEl = document.getElementById("rankTitle");
    if (titleEl) titleEl.textContent = rank.title;
    const xpEl = document.getElementById("rankXpLabel");
    if (xpEl) xpEl.textContent = `${xp} XP`;
    const nextEl = document.getElementById("rankNextLabel");
    if (nextEl) {
      nextEl.textContent = nextRank
        ? `Next: ${nextRank.tier} ${nextRank.title} (${nextRank.minXp} XP)`
        : "Max Rank Reached ✦";
    }
    const barEl = document.getElementById("rankXpBar");
    if (barEl) barEl.style.width = `${progressPct}%`;

    const streakPill = document.getElementById("globalStreakPill");
    const streakLbl = document.getElementById("globalStreakLabel");
    if (streakLbl) streakLbl.textContent = `${streak}d streak`;
    if (streakPill) streakPill.classList.toggle("is-hot", streak > 0);

    // Daily Trifecta
    const triWrap = document.getElementById("trifectaWrap");
    if (triWrap) triWrap.classList.toggle("is-complete", tri.allDone);
    const triStatus = document.getElementById("trifectaStatus");
    if (triStatus) triStatus.textContent = tri.allDone ? "✦ Trifecta Complete!" : `${tri.count} / 3`;

    const updateChip = (id, done) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("done", done);
      const chk = el.querySelector(".t-check");
      if (chk) chk.textContent = done ? "✓" : "○";
    };
    updateChip("trifectaAi", tri.ai);
    updateChip("trifectaDsa", tri.dsa);
    updateChip("trifectaIq", tri.iq);

    // 12-Week (84-Day) Consistency Heatmap (Sun -> Sat aligned, ending this week)
    const grid = document.getElementById("activityHeatmapGrid");
    if (grid) {
      const today = todayStr();
      const [ty, tm, td] = today.split("-").map(Number);
      const todayDate = new Date(ty, tm - 1, td);
      const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
      const endOfWeek = addDays(today, 6 - dayOfWeek);
      const startDate = addDays(endOfWeek, -83); // 12 columns x 7 rows = 84 cells

      let activeDays = 0;
      const cells = [];
      for (let i = 0; i < 84; i++) {
        const dStr = addDays(startDate, i);
        const isFuture = dStr > today;
        const entry = actMap[dStr] || { ai: 0, dsa: 0, iq: 0, total: 0 };
        if (!isFuture && entry.total > 0) activeDays++;
        const lvl = entry.total === 0 ? 0 : (entry.total === 1 ? 1 : (entry.total === 2 ? 2 : (entry.total <= 4 ? 3 : 4)));
        const parts = [];
        if (entry.ai) parts.push(`${entry.ai} AI`);
        if (entry.dsa) parts.push(`${entry.dsa} DSA`);
        if (entry.iq) parts.push(`${entry.iq} Defense`);
        const label = isFuture
          ? `${formatShortDate(dStr)} · upcoming`
          : (entry.total > 0
              ? `${formatShortDate(dStr)} · ${entry.total} action${entry.total === 1 ? "" : "s"} (${parts.join(", ")})`
              : `${formatShortDate(dStr)} · no activity logged`);

        cells.push(
          `<button class="hm-cell lvl-${lvl} ${dStr === today ? "is-today" : ""} ${isFuture ? "is-future" : ""}" type="button" data-hm-label="${escapeHtml(label)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></button>`
        );
      }
      grid.innerHTML = cells.join("");

      const activeEl = document.getElementById("heatmapActiveDays");
      if (activeEl) activeEl.textContent = `${activeDays} active day${activeDays === 1 ? "" : "s"}`;
    }

    // Desktop Curriculum Explorer Tree
    const tree = document.getElementById("sidebarRoadmapTree");
    if (tree) {
      const next = getNextStep();
      const totalDone = ALL_STEPS.filter((s) => isDone(s.id)).length;
      const sumEl = document.getElementById("roadmapSummaryVal");
      if (sumEl) sumEl.textContent = `${totalDone}/${ALL_STEPS.length}`;

      tree.innerHTML = CURRICULUM.map((mod) => {
        const steps = ALL_STEPS.filter((s) => s.moduleId === mod.id);
        const done = steps.filter((s) => isDone(s.id)).length;
        const isComplete = done === steps.length && steps.length > 0;
        const isActive = next && next.moduleId === mod.id;
        return `
          <button class="roadmap-item ${isActive ? "is-active" : ""} ${isComplete ? "is-complete" : ""}" type="button" data-roadmap-mod="${escapeHtml(mod.id)}">
            <span class="roadmap-item-left">
              <span class="roadmap-dot"></span>
              <span class="roadmap-label">0${mod.number} · ${escapeHtml(mod.title)}</span>
            </span>
            <span class="roadmap-count">${isComplete ? "✓" : `${done}/${steps.length}`}</span>
          </button>
        `;
      }).join("");
    }
  }

  function fireCelebration(intensity = "normal") {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("celebrationCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);

    const count = intensity === "big" ? 54 : (intensity === "subtle" ? 16 : 30);
    const colors = ["#38bdf8", "#34d399", "#a78bfa", "#fbbf24", "#fb7185"];
    const originX = w * 0.5;
    const originY = Math.min(h * 0.32, 260);
    const particles = Array.from({ length: count }, () => {
      const angle = (Math.random() * Math.PI * 2);
      const speed = (intensity === "big" ? 5.5 : 3.8) + Math.random() * 5.2;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 4 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      };
    });

    let frame = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.rot += p.vrot;
        p.life -= 0.018;
        if (p.life > 0) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      if (alive > 0 && frame < 75) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    requestAnimationFrame(tick);
  }

  function checkAndCelebrate(prevTier, prevTrifecta, baseIntensity = "normal") {
    const afterRank = computeXpAndRank().rank;
    const afterTrifecta = computeDailyTrifecta().allDone;

    if (afterRank.tier !== prevTier) {
      fireCelebration("big");
      showToast(`✦ Rank Up! You reached ${afterRank.tier} ${afterRank.title}!`);
      return;
    }
    if (!prevTrifecta && afterTrifecta) {
      fireCelebration("big");
      showToast("✦ Daily Trifecta Complete! (AI + DSA + Defense logged today)");
      return;
    }
    fireCelebration(baseIntensity);
  }

  // =========================================================================
  // SHARED DETAIL MODAL (AI STEP OR DSA PROBLEM)
  // =========================================================================
  function openAiModal(stepId) {
    activeModal = { kind: "ai", id: stepId };
    renderAiModal(stepId);
    document.getElementById("stepModalBackdrop").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function openDsaModal(problemId) {
    activeModal = { kind: "dsa", id: problemId };
    renderDsaModal(problemId);
    document.getElementById("stepModalBackdrop").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeDetailModal() {
    activeModal = null;
    document.getElementById("stepModalBackdrop").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderAiModal(stepId) {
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
    const tutorPromptText = buildTutorPrompt(step);
    const tutorCardHtml = `
      <div class="tutor-card">
        <div class="tutor-card-head">
          <div>
            <div class="section-heading" style="color: var(--violet); margin: 0;">✦ AI Tutor Prompt (Claude / ChatGPT / Gemini)</div>
            <p class="tutor-card-sub">Teaches only the core theory + worked examples + 2–3 tiny muscle-memory drills (no lab spoilers).</p>
          </div>
          <button class="btn btn-tutor btn-sm" type="button" id="modalCopyTutorBtn">Copy Prompt</button>
        </div>
        <details class="tutor-preview">
          <summary>Preview tailored prompt for ${escapeHtml(step.code)}</summary>
          <pre class="tutor-prompt-pre">${escapeHtml(tutorPromptText)}</pre>
        </details>
      </div>
    `;

    document.getElementById("stepModalBody").innerHTML = `
      <h2 class="modal-step-title" id="modalStepTitle">${escapeHtml(step.code)} · ${escapeHtml(step.title)}</h2>
      <p class="modal-desc">${escapeHtml(step.intro)}</p>

      <div class="focus-box">
        <div class="focus-title">${step.type === "build" ? "Build Focus" : "What to Focus On"}</div>
        <ul class="focus-list">
          ${step.focusPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
        </ul>
      </div>

      ${tutorCardHtml}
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

    const noteEl = document.getElementById("stepNoteInput");
    noteEl.addEventListener("input", () => {
      state.notes[step.id] = noteEl.value;
      saveState();
      renderModules();
    });

    document.getElementById("modalCopyTutorBtn")?.addEventListener("click", () => {
      copyTextToClipboard(tutorPromptText, `Copied AI Tutor Prompt for ${step.code}! Paste into Claude/ChatGPT.`);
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
        activeModal = { kind: "ai", id: nextStep.id };
        renderAiModal(nextStep.id);
      }
    });

    if (prevStep) {
      document.getElementById("modalPrevBtn").addEventListener("click", () => {
        activeModal = { kind: "ai", id: prevStep.id };
        renderAiModal(prevStep.id);
      });
    }
    if (nextStep) {
      document.getElementById("modalNextBtn").addEventListener("click", () => {
        activeModal = { kind: "ai", id: nextStep.id };
        renderAiModal(nextStep.id);
      });
    }
  }

  function renderDsaModal(problemId) {
    const idx = ALL_DSA.findIndex((p) => p.id === problemId);
    if (idx === -1) return;
    const p = ALL_DSA[idx];
    const rec = getDsaRecord(p.id);
    const prevP = idx > 0 ? ALL_DSA[idx - 1] : null;
    const nextP = idx < ALL_DSA.length - 1 ? ALL_DSA[idx + 1] : null;

    const diffBadge = p.difficulty === "Easy"
      ? `<span class="badge badge-easy">Easy</span>`
      : `<span class="badge badge-medium">Medium</span>`;

    document.getElementById("modalBadges").innerHTML = `
      <span class="badge badge-time">Pattern ${p.patternNumber}: ${escapeHtml(p.patternTitle)}</span>
      ${diffBadge}
      <span class="badge badge-time">LC #${p.num}</span>
      <span class="badge badge-time">${escapeHtml(p.complexity)}</span>
    `;

    const historyLine = rec && rec.reps
      ? `<div class="focus-box">
           <div class="focus-title">Spaced Repetition Status</div>
           <p class="modal-desc" style="margin:0;">
             Solved <strong>${rec.reps} time${rec.reps === 1 ? "" : "s"}</strong> · Last solved <strong>${escapeHtml(rec.lastSolved)}</strong> · Next scheduled rewrite: <strong>${escapeHtml(rec.nextReview)}</strong>
           </p>
         </div>`
      : "";

    document.getElementById("stepModalBody").innerHTML = `
      <h2 class="modal-step-title" id="modalStepTitle">#${p.num} · ${escapeHtml(p.title)}</h2>
      <p class="modal-desc">${escapeHtml(p.why)}</p>
      ${historyLine}

      <details class="hint-box">
        <summary>
          <span>Reveal 1-Line Pattern Invariant Hint</span>
          <span class="muted-hint">Only after 15m solo try</span>
        </summary>
        <p>${escapeHtml(p.hint)}</p>
      </details>

      <div class="btn-row" style="margin-top: 0;">
        <a class="btn btn-primary" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Open #${p.num} on LeetCode ↗</a>
        <button class="btn btn-tutor btn-sm" type="button" id="modalDsaCopyTutorBtn" title="Copy a Socratic DSA tutor prompt (visual trace + warmups, zero solution spoilers)">✦ Copy Tutor Prompt</button>
        <button class="btn btn-secondary btn-sm" type="button" id="modalPinTodayBtn">Pin as Today's Workout</button>
      </div>

      <div class="rating-section">
        <div class="rating-label">Log Solve / Rewrite From Scratch:</div>
        <div class="rating-grid">
          <button class="rate-btn hard" type="button" data-modal-rate="hard">
            <strong>Need Rewrite</strong>
            <span>Retry in 1d</span>
          </button>
          <button class="rate-btn good" type="button" data-modal-rate="good">
            <strong>Solved w/ Effort</strong>
            <span>Revisit in 4d</span>
          </button>
          <button class="rate-btn easy" type="button" data-modal-rate="easy">
            <strong>Solved Cold ✓</strong>
            <span>7d → 14d → 30d</span>
          </button>
        </div>
      </div>

      <div class="section-block">
        <label class="field-label" for="dsaNoteInput">My Pattern Takeaway &amp; Edge Cases (Auto-saved)</label>
        <textarea id="dsaNoteInput" class="notes-textarea" rows="3" placeholder="Write the invariant or off-by-one trap you want to remember next time...">${escapeHtml(rec?.note || "")}</textarea>
      </div>
    `;

    document.getElementById("stepModalFooter").innerHTML = `
      <div class="btn-row" style="margin-top: 0;">
        <button class="btn btn-ghost btn-sm" type="button" id="modalPrevBtn" ${prevP ? "" : "disabled"}>← Prev</button>
        <button class="btn btn-ghost btn-sm" type="button" id="modalNextBtn" ${nextP ? "" : "disabled"}>Next →</button>
      </div>
      ${rec?.reps ? `<button class="btn btn-danger-outline btn-sm" type="button" id="dsaResetOneBtn">Clear Reps</button>` : `<span class="muted-hint">Rate above to log</span>`}
    `;

    document.querySelectorAll("[data-modal-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recordDsaAttempt(p.id, btn.getAttribute("data-modal-rate"));
      });
    });

    document.getElementById("modalPinTodayBtn")?.addEventListener("click", () => {
      dsaFocusOverrideId = p.id;
      renderDsaTodayCard();
      renderDsaPatterns();
      closeDetailModal();
      showToast(`Pinned #${p.num} to Today's Workout.`);
    });

    document.getElementById("modalDsaCopyTutorBtn")?.addEventListener("click", () => {
      copyTextToClipboard(buildDsaTutorPrompt(p), `Copied Socratic DSA Tutor Prompt for #${p.num} (no spoilers)!`);
    });

    document.getElementById("dsaResetOneBtn")?.addEventListener("click", () => {
      const note = state.dsa.items[p.id]?.note || "";
      if (note) state.dsa.items[p.id] = { reps: 0, level: 0, note };
      else delete state.dsa.items[p.id];
      saveState();
      renderAll();
      renderDsaModal(p.id);
      showToast(`Cleared reps for #${p.num}.`);
    });

    const noteEl = document.getElementById("dsaNoteInput");
    noteEl.addEventListener("input", () => {
      if (!state.dsa.items[p.id]) state.dsa.items[p.id] = { reps: 0, level: 0, note: "" };
      state.dsa.items[p.id].note = noteEl.value;
      saveState();
      renderDsaPatterns();
    });

    if (prevP) {
      document.getElementById("modalPrevBtn").addEventListener("click", () => {
        activeModal = { kind: "dsa", id: prevP.id };
        renderDsaModal(prevP.id);
      });
    }
    if (nextP) {
      document.getElementById("modalNextBtn").addEventListener("click", () => {
        activeModal = { kind: "dsa", id: nextP.id };
        renderDsaModal(nextP.id);
      });
    }
  }

  // =========================================================================
  // AUTO-SYNC VIA PRIVATE GITHUB GIST (ZERO BACKEND, ₦0 FOREVER)
  // =========================================================================
  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_SYNC_KEY);
      if (!raw) return { token: "", gistId: "", lastSyncedAt: null };
      const parsed = JSON.parse(raw);
      return {
        token: typeof parsed.token === "string" ? parsed.token.trim() : "",
        gistId: typeof parsed.gistId === "string" ? parsed.gistId.trim() : "",
        lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null
      };
    } catch {
      return { token: "", gistId: "", lastSyncedAt: null };
    }
  }

  function saveCloudConfig() {
    try {
      localStorage.setItem(CLOUD_SYNC_KEY, JSON.stringify(cloudConfig));
    } catch {}
  }

  function setCloudStatus(status, message = "") {
    cloudSyncState = { status, message };
    renderCloudSyncUI();
  }

  function formatRelativeTime(iso) {
    if (!iso) return "never";
    const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 10) return "just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.round(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return iso.slice(0, 10);
  }

  function renderCloudSyncUI() {
    const dot = document.getElementById("syncStatusDot");
    const pill = document.getElementById("cloudSyncStatusPill");
    const setupArea = document.getElementById("cloudSyncSetupArea");
    const connArea = document.getElementById("cloudSyncConnectedArea");
    const meta = document.getElementById("cloudSyncMeta");
    const viewLink = document.getElementById("viewGistLink");

    const connected = Boolean(cloudConfig.token);
    if (dot) {
      dot.classList.toggle("hidden", !connected);
      dot.classList.toggle("syncing", cloudSyncState.status === "syncing");
      dot.classList.toggle("error", cloudSyncState.status === "error");
    }

    if (setupArea) setupArea.classList.toggle("hidden", connected);
    if (connArea) connArea.classList.toggle("hidden", !connected);

    if (pill) {
      pill.classList.remove("synced", "syncing", "error");
      if (!connected) {
        pill.textContent = "Off";
      } else if (cloudSyncState.status === "syncing") {
        pill.textContent = "Syncing…";
        pill.classList.add("syncing");
      } else if (cloudSyncState.status === "error") {
        pill.textContent = "Error";
        pill.classList.add("error");
      } else {
        pill.textContent = "Auto-Sync On";
        pill.classList.add("synced");
      }
    }

    if (meta && connected) {
      if (cloudSyncState.status === "error" && cloudSyncState.message) {
        meta.textContent = `Sync error: ${cloudSyncState.message}`;
      } else {
        const last = cloudConfig.lastSyncedAt ? formatRelativeTime(cloudConfig.lastSyncedAt) : "not yet";
        const gistTag = cloudConfig.gistId ? `Gist ${cloudConfig.gistId.slice(0, 8)}…` : "locating Gist…";
        meta.textContent = `Connected (${gistTag}) · Last synced: ${last}`;
      }
    }

    if (viewLink) {
      if (cloudConfig.gistId) {
        viewLink.href = `https://gist.github.com/${cloudConfig.gistId}`;
        viewLink.classList.remove("hidden");
      } else {
        viewLink.classList.add("hidden");
      }
    }
  }

  function mergeStates(localRaw, remoteRaw) {
    const loc = normalizeState(localRaw);
    const rem = normalizeState(remoteRaw);
    const locTime = loc.updatedAt ? new Date(loc.updatedAt).getTime() : 0;
    const remTime = rem.updatedAt ? new Date(rem.updatedAt).getTime() : 0;
    const preferRemote = remTime >= locTime;

    // 1. Merge completed + tombstones (newest per-step action wins)
    const completed = {};
    const tombstones = {};
    const allStepIds = new Set([
      ...Object.keys(loc.completed),
      ...Object.keys(rem.completed),
      ...Object.keys(loc.tombstones),
      ...Object.keys(rem.tombstones)
    ]);
    allStepIds.forEach((id) => {
      const cTimes = [loc.completed[id], rem.completed[id]].filter(Boolean).sort();
      const tTimes = [loc.tombstones[id], rem.tombstones[id]].filter(Boolean).sort();
      const latestComp = cTimes.length ? cTimes[cTimes.length - 1] : null;
      const latestTomb = tTimes.length ? tTimes[tTimes.length - 1] : null;
      if (latestComp && (!latestTomb || latestComp >= latestTomb)) {
        completed[id] = latestComp;
      } else if (latestTomb) {
        tombstones[id] = latestTomb;
      }
    });

    // 2. Merge checklists (union of checked items; prefer newer state if cleared)
    const checklists = {};
    const allChecklistIds = new Set([...Object.keys(loc.checklists), ...Object.keys(rem.checklists)]);
    allChecklistIds.forEach((id) => {
      const merged = { ...(loc.checklists[id] || {}), ...(rem.checklists[id] || {}) };
      if (Object.keys(merged).length) checklists[id] = merged;
    });

    // 3. Merge notes (prefer non-empty; when both exist, prefer newer updatedAt side)
    const notes = {};
    const allNoteIds = new Set([...Object.keys(loc.notes), ...Object.keys(rem.notes)]);
    allNoteIds.forEach((id) => {
      const ln = (loc.notes[id] || "").trim();
      const rn = (rem.notes[id] || "").trim();
      if (ln && rn) notes[id] = preferRemote ? rem.notes[id] : loc.notes[id];
      else if (rn) notes[id] = rem.notes[id];
      else if (ln) notes[id] = loc.notes[id];
    });

    // 4. Merge DSA items (higher reps wins; on tie, newer lastSolved wins; preserve note)
    const dsaItems = {};
    const allDsaIds = new Set([...Object.keys(loc.dsa.items), ...Object.keys(rem.dsa.items)]);
    allDsaIds.forEach((id) => {
      const a = loc.dsa.items[id];
      const b = rem.dsa.items[id];
      if (a && !b) { dsaItems[id] = { ...a }; return; }
      if (b && !a) { dsaItems[id] = { ...b }; return; }
      let winner = a;
      if ((b.reps || 0) > (a.reps || 0)) winner = b;
      else if ((b.reps || 0) === (a.reps || 0) && String(b.lastSolved || "") > String(a.lastSolved || "")) winner = b;
      const note = (preferRemote ? b.note : a.note) || a.note || b.note || "";
      dsaItems[id] = { ...winner, note };
    });

    // 5. Merge DSA daily counts (max per day so streak never drops)
    const dsaDates = {};
    const allDates = new Set([...Object.keys(loc.dsa.dates), ...Object.keys(rem.dsa.dates)]);
    allDates.forEach((d) => {
      dsaDates[d] = Math.max(Number(loc.dsa.dates[d] || 0), Number(rem.dsa.dates[d] || 0));
    });

    // 6. Merge Interview Arena items & daily counts
    const iqItems = {};
    const allIqIds = new Set([...Object.keys(loc.interview.items), ...Object.keys(rem.interview.items)]);
    allIqIds.forEach((id) => {
      const a = loc.interview.items[id];
      const b = rem.interview.items[id];
      if (a && !b) { iqItems[id] = { ...a }; return; }
      if (b && !a) { iqItems[id] = { ...b }; return; }
      let winner = a;
      if ((b.reps || 0) > (a.reps || 0)) winner = b;
      else if ((b.reps || 0) === (a.reps || 0) && String(b.lastPracticed || "") > String(a.lastPracticed || "")) winner = b;
      const note = (preferRemote ? b.note : a.note) || a.note || b.note || "";
      iqItems[id] = { ...winner, note };
    });

    const iqDates = {};
    const allIqDates = new Set([...Object.keys(loc.interview.dates), ...Object.keys(rem.interview.dates)]);
    allIqDates.forEach((d) => {
      iqDates[d] = Math.max(Number(loc.interview.dates[d] || 0), Number(rem.interview.dates[d] || 0));
    });

    // 7. Merge Pass #2 core rewrite drills (higher reps wins; tie -> newer lastDone)
    const rewrites = {};
    const allRwIds = new Set([...Object.keys(loc.rewrites || {}), ...Object.keys(rem.rewrites || {})]);
    allRwIds.forEach((id) => {
      const a = loc.rewrites[id];
      const b = rem.rewrites[id];
      if (a && !b) { rewrites[id] = { ...a }; return; }
      if (b && !a) { rewrites[id] = { ...b }; return; }
      let winner = a;
      if ((b.reps || 0) > (a.reps || 0)) winner = b;
      else if ((b.reps || 0) === (a.reps || 0) && String(b.lastDone || "") > String(a.lastDone || "")) winner = b;
      rewrites[id] = { ...winner };
    });

    return {
      completed,
      tombstones,
      checklists,
      notes,
      dsa: { items: dsaItems, dates: dsaDates },
      interview: { items: iqItems, dates: iqDates },
      rewrites,
      updatedAt: new Date(Math.max(locTime, remTime, Date.now())).toISOString()
    };
  }

  async function githubApi(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": `Bearer ${cloudConfig.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      let errText = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        if (body && body.message) errText = body.message;
      } catch {}
      throw new Error(errText);
    }
    return res.json();
  }

  async function findOrCreateSyncGist() {
    // 1. If we already saved a gistId, try fetching it directly
    if (cloudConfig.gistId) {
      try {
        const existing = await githubApi(`https://api.github.com/gists/${cloudConfig.gistId}`);
        if (existing && existing.files && existing.files[GIST_FILENAME]) {
          return existing;
        }
      } catch {
        cloudConfig.gistId = "";
      }
    }

    // 2. Auto-discover an existing sync gist on this GitHub account
    const list = await githubApi("https://api.github.com/gists?per_page=100");
    if (Array.isArray(list)) {
      const found = list.find((g) => g.files && g.files[GIST_FILENAME]);
      if (found) {
        cloudConfig.gistId = found.id;
        saveCloudConfig();
        return await githubApi(`https://api.github.com/gists/${found.id}`);
      }
    }

    // 3. Create a brand-new private (secret) Gist initialized with current state
    const created = await githubApi("https://api.github.com/gists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: {
          [GIST_FILENAME]: { content: JSON.stringify(state, null, 2) }
        }
      })
    });
    cloudConfig.gistId = created.id;
    cloudConfig.lastSyncedAt = new Date().toISOString();
    saveCloudConfig();
    return created;
  }

  async function cloudPush(silent = true) {
    if (!cloudConfig.token || cloudInFlight) return;
    cloudInFlight = true;
    setCloudStatus("syncing");
    try {
      if (!cloudConfig.gistId) {
        await findOrCreateSyncGist();
      }
      await githubApi(`https://api.github.com/gists/${cloudConfig.gistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: GIST_DESCRIPTION,
          files: {
            [GIST_FILENAME]: { content: JSON.stringify(state, null, 2) }
          }
        })
      });
      cloudConfig.lastSyncedAt = new Date().toISOString();
      saveCloudConfig();
      setCloudStatus("synced");
      if (!silent) showToast("Synced to GitHub Gist!");
    } catch (err) {
      setCloudStatus("error", err.message || "Push failed");
      if (!silent) showToast(`Sync failed: ${err.message}`);
    } finally {
      cloudInFlight = false;
    }
  }

  async function cloudPullAndMerge(silent = true) {
    if (!cloudConfig.token || cloudInFlight) return;
    cloudInFlight = true;
    lastCloudPullMs = Date.now();
    setCloudStatus("syncing");
    try {
      const gist = await findOrCreateSyncGist();
      const fileObj = gist.files && gist.files[GIST_FILENAME];
      let remoteRaw = null;
      if (fileObj) {
        const text = fileObj.truncated && fileObj.raw_url
          ? await (await fetch(fileObj.raw_url)).text()
          : (fileObj.content || "");
        if (text.trim()) remoteRaw = JSON.parse(text);
      }

      if (remoteRaw) {
        const beforeStr = JSON.stringify({ ...state, updatedAt: null });
        const remoteNorm = normalizeState(remoteRaw);
        const remoteStr = JSON.stringify({ ...remoteNorm, updatedAt: null });
        const merged = mergeStates(state, remoteNorm);
        const mergedStr = JSON.stringify({ ...merged, updatedAt: null });

        if (mergedStr !== beforeStr) {
          state = merged;
          saveState({ skipCloudPush: true, preserveTimestamp: true });
          ensureActiveGroupsOpen();
          renderAll();
          if (activeModal) {
            if (activeModal.kind === "ai") renderAiModal(activeModal.id);
            else renderDsaModal(activeModal.id);
          }
        }

        // If local had newer edits not yet in remote, push merged result back
        if (mergedStr !== remoteStr) {
          await githubApi(`https://api.github.com/gists/${cloudConfig.gistId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              description: GIST_DESCRIPTION,
              files: {
                [GIST_FILENAME]: { content: JSON.stringify(state, null, 2) }
              }
            })
          });
        }
      }

      cloudConfig.lastSyncedAt = new Date().toISOString();
      saveCloudConfig();
      setCloudStatus("synced");
      if (!silent) showToast("Auto-sync complete!");
    } catch (err) {
      setCloudStatus("error", err.message || "Could not reach GitHub");
      if (!silent) showToast(`Auto-sync error: ${err.message}`);
    } finally {
      cloudInFlight = false;
    }
  }

  function scheduleCloudPush() {
    if (!cloudConfig.token) return;
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      cloudPush(true);
    }, 1200);
  }

  // =========================================================================
  // SYNC & BACKUP (INCLUDES BOTH AI TRACK + DAILY DSA GYM!)
  // =========================================================================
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
    const tokInput = document.getElementById("gistTokenInput");
    if (tokInput) tokInput.value = "";
    renderCloudSyncUI();
    document.getElementById("syncModalBackdrop").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeSyncModal() {
    document.getElementById("syncModalBackdrop").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function applyImportedState(parsed) {
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup object");
    state = normalizeState(parsed);
    saveState();
    ensureActiveGroupsOpen();
    renderAll();
    closeSyncModal();
    showToast("Progress restored (AI Track + Daily DSA)!");
  }

  // Theme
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

  function updateFabVisibility() {
    const fab = document.getElementById("jumpNextBtn");
    const heroEl = activeTab === "dsa"
      ? document.getElementById("dsaTodayCard")
      : (activeTab === "interview"
          ? document.getElementById("iqTodayCard")
          : document.getElementById("nextUpCard"));
    if (!heroEl) return;
    const rect = heroEl.getBoundingClientRect();
    fab.textContent = activeTab === "dsa"
      ? "↑ Today's DSA"
      : (activeTab === "interview" ? "↑ Today's Defense" : "↑ Next Up");
    fab.classList.toggle("hidden", rect.bottom > 80);
  }

  function renderAll() {
    renderStudioSidebar();
    renderStats();
    renderHero();
    renderCoreRewrites();
    renderModules();
    renderDsaStats();
    renderDsaTodayCard();
    renderDsaPatterns();
    renderIqStats();
    renderIqTodayCard();
    renderIqModules();
  }

  function bindEvents() {
    // Primary Tabs
    document.getElementById("tabAiBtn").addEventListener("click", () => setActiveTab("ai"));
    document.getElementById("tabDsaBtn").addEventListener("click", () => setActiveTab("dsa"));
    document.getElementById("tabInterviewBtn")?.addEventListener("click", () => setActiveTab("interview"));

    // Daily Trifecta Quick-Jump
    document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-jump-tab");
        setActiveTab(tab);
        document.querySelector(".workbench-main")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Heatmap hover/tap inspection
    const hmGrid = document.getElementById("activityHeatmapGrid");
    const hmCaption = document.getElementById("heatmapCaption");
    if (hmGrid && hmCaption) {
      const updateCaption = (e) => {
        const cell = e.target.closest("[data-hm-label]");
        if (cell) hmCaption.textContent = cell.getAttribute("data-hm-label");
      };
      hmGrid.addEventListener("mouseover", updateCaption);
      hmGrid.addEventListener("click", updateCaption);
    }

    // Desktop Curriculum Explorer quick-jump
    document.getElementById("sidebarRoadmapTree")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-roadmap-mod]");
      if (!btn) return;
      const modId = btn.getAttribute("data-roadmap-mod");
      setActiveTab("ai");
      openModules.add(modId);
      renderModules();
      const modEl = document.querySelector(`.module-card[data-module-id="${modId}"]`);
      if (modEl) modEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Pass #2 Blank-File Core Rewrites delegation
    document.getElementById("coreRewritesList")?.addEventListener("click", (e) => {
      const promptBtn = e.target.closest("[data-rw-prompt]");
      if (promptBtn) {
        const drill = CORE_REWRITES.find((d) => d.id === promptBtn.getAttribute("data-rw-prompt"));
        if (drill) {
          copyTextToClipboard(buildRewritePrompt(drill), `Copied blank-file rewrite prompt for ${drill.name}!`);
        }
        return;
      }
      const logBtn = e.target.closest("[data-rw-log]");
      if (logBtn) {
        logCoreRewrite(logBtn.getAttribute("data-rw-log"));
      }
    });

    // AI Track delegation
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
      if (openEl) openAiModal(openEl.getAttribute("data-id"));
    });

    // AI Filters & Search
    document.getElementById("filterPills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      document.querySelectorAll("#filterPills .pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.getAttribute("data-filter");
      renderModules();
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderModules();
    });

    // DSA Patterns delegation
    document.getElementById("dsaPatternsContainer").addEventListener("click", (e) => {
      const patBtn = e.target.closest("[data-dsa-toggle-pat]");
      if (patBtn) {
        const patId = patBtn.getAttribute("data-dsa-toggle-pat");
        if (openPatterns.has(patId)) openPatterns.delete(patId);
        else openPatterns.add(patId);
        renderDsaPatterns();
        return;
      }
      const openBtn = e.target.closest("[data-dsa-open]");
      if (openBtn) openDsaModal(openBtn.getAttribute("data-dsa-open"));
    });

    // DSA Filters & Search
    document.getElementById("dsaFilterPills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      document.querySelectorAll("#dsaFilterPills .pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      dsaFilter = btn.getAttribute("data-dsa-filter");
      renderDsaPatterns();
    });

    document.getElementById("dsaSearchInput").addEventListener("input", (e) => {
      dsaSearch = e.target.value;
      renderDsaPatterns();
    });

    // Interview Arena delegation
    document.getElementById("iqListContainer")?.addEventListener("click", (e) => {
      const modBtn = e.target.closest("[data-iq-toggle-mod]");
      if (modBtn) {
        const mNum = Number(modBtn.getAttribute("data-iq-toggle-mod"));
        if (openIqModules.has(mNum)) openIqModules.delete(mNum);
        else openIqModules.add(mNum);
        renderIqModules();
        return;
      }
      const selBtn = e.target.closest("[data-iq-select]");
      if (selBtn) {
        const qId = selBtn.getAttribute("data-iq-select");
        iqFocusOverrideId = qId;
        iqRevealedId = null;
        resetIqTimer(false);
        renderIqTodayCard();
        renderIqModules();
        document.getElementById("iqTodayCard")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    document.getElementById("iqFilterPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      document.querySelectorAll("#iqFilterPills .pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      iqFilter = btn.getAttribute("data-iq-filter");
      renderIqModules();
    });

    document.getElementById("iqSearchInput")?.addEventListener("input", (e) => {
      iqSearch = e.target.value;
      renderIqModules();
    });

    // Theme
    document.getElementById("themeBtn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Modals
    document.getElementById("closeStepModal").addEventListener("click", closeDetailModal);
    document.getElementById("stepModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "stepModalBackdrop") closeDetailModal();
    });

    document.getElementById("syncBtn").addEventListener("click", openSyncModal);
    document.getElementById("closeSyncModal").addEventListener("click", closeSyncModal);
    document.getElementById("syncModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "syncModalBackdrop") closeSyncModal();
    });

    // GitHub Gist Auto-Sync controls
    document.getElementById("connectCloudSyncBtn")?.addEventListener("click", async () => {
      const token = (document.getElementById("gistTokenInput")?.value || "").trim();
      if (!token) {
        showToast("Paste your GitHub gist token first.");
        return;
      }
      cloudConfig.token = token;
      cloudConfig.gistId = "";
      saveCloudConfig();
      renderCloudSyncUI();
      await cloudPullAndMerge(false);
      if (cloudSyncState.status === "error") {
        // Keep token cleared if auth clearly failed so user can re-paste
        if (/401|bad credentials/i.test(cloudSyncState.message)) {
          cloudConfig = { token: "", gistId: "", lastSyncedAt: null };
          saveCloudConfig();
          renderCloudSyncUI();
        }
      }
    });

    document.getElementById("forceCloudSyncBtn")?.addEventListener("click", async () => {
      await cloudPullAndMerge(false);
    });

    document.getElementById("disconnectCloudSyncBtn")?.addEventListener("click", () => {
      if (!confirm("Disconnect GitHub auto-sync on this browser? Your local progress and GitHub Gist will stay intact.")) return;
      clearTimeout(cloudPushTimer);
      cloudConfig = { token: "", gistId: "", lastSyncedAt: null };
      saveCloudConfig();
      setCloudStatus("off");
      showToast("Auto-sync disconnected on this device.");
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && cloudConfig.token && Date.now() - lastCloudPullMs > 30000) {
        cloudPullAndMerge(true);
      }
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
      a.download = `ai-engineering-lab-progress-${todayStr()}.json`;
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
      if (!confirm("Reset all AI Engineering and Daily DSA progress & notes on this device?")) return;
      state = defaultState();
      saveState();
      openModules.clear();
      openPatterns.clear();
      openIqModules.clear();
      dsaFocusOverrideId = null;
      iqFocusOverrideId = null;
      iqRevealedId = null;
      resetIqTimer(false);
      ensureActiveGroupsOpen();
      renderAll();
      closeSyncModal();
      showToast("All progress reset.");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (activeModal) closeDetailModal();
        else closeSyncModal();
      }
    });

    window.addEventListener("scroll", updateFabVisibility, { passive: true });
    document.getElementById("jumpNextBtn").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Boot
  initTheme();
  const hmDetails = document.getElementById("heatmapDetails");
  if (hmDetails && window.innerWidth < 1024) {
    hmDetails.removeAttribute("open");
  }
  ensureActiveGroupsOpen();
  renderAll();
  setActiveTab(activeTab);
  bindEvents();
  renderCloudSyncUI();
  if (cloudConfig.token) {
    cloudPullAndMerge(true);
  }
})();
