/* ==========================================================================
   Math for AI — Interactive Visual Playground (100% Client-Side Pure JS)
   1. Live Pure-JS Value Autograd + 2->4->1 XOR MLP (tanh ON vs. OFF)
   2. Interactive 2D Cosine Similarity & Scale Invariance Explorer
   3. Softmax Temperature & +1000 Overflow Stress-Tester
   4. Cross-Entropy & Log-Sum-Exp Underflow Lab
   ========================================================================== */

(function () {
  "use strict";

  const THEME_KEY = "ai_engineering_lab_theme_v1";

  // -------------------------------------------------------------------------
  // Theme Sync (matches docs/app.js)
  // -------------------------------------------------------------------------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f8fafc" : "#0b1120");
    localStorage.setItem(THEME_KEY, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === "light" ? "light" : "dark");
    document.getElementById("pgThemeBtn")?.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "light" ? "dark" : "light");
      redrawAllCanvases();
    });
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  // -------------------------------------------------------------------------
  // Tab Switcher
  // -------------------------------------------------------------------------
  let activeTab = "xor";

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll("[data-pg-tab]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-pg-tab") === tab;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    ["xor", "cosine", "softmax", "ce"].forEach((id) => {
      document.getElementById(`panel-${id}`)?.classList.toggle("hidden", id !== tab);
    });
    if (tab !== "xor" && xorRunning) pauseXor();
    redrawAllCanvases();
  }

  function initTabs() {
    document.querySelectorAll("[data-pg-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-pg-tab")));
    });
    const hash = window.location.hash.replace("#", "");
    if (["xor", "cosine", "softmax", "ce"].includes(hash)) {
      switchTab(hash);
    }
  }

  // =========================================================================
  // MODULE 4 (CENTERPIECE): PURE-JS VALUE AUTOGRAD & LIVE XOR MLP
  // =========================================================================
  class Value {
    constructor(data, children = []) {
      this.data = Number(data);
      this.grad = 0.0;
      this._backward = () => {};
      this._prev = children;
    }

    add(other) {
      const o = other instanceof Value ? other : new Value(other);
      const out = new Value(this.data + o.data, [this, o]);
      out._backward = () => {
        this.grad += out.grad;
        o.grad += out.grad;
      };
      return out;
    }

    sub(other) {
      const o = other instanceof Value ? other : new Value(other);
      return this.add(o.mul(-1));
    }

    mul(other) {
      const o = other instanceof Value ? other : new Value(other);
      const out = new Value(this.data * o.data, [this, o]);
      out._backward = () => {
        this.grad += o.data * out.grad;
        o.grad += this.data * out.grad;
      };
      return out;
    }

    pow(exp) {
      const out = new Value(Math.pow(this.data, exp), [this]);
      out._backward = () => {
        this.grad += exp * Math.pow(this.data, exp - 1) * out.grad;
      };
      return out;
    }

    tanh() {
      const t = Math.tanh(this.data);
      const out = new Value(t, [this]);
      out._backward = () => {
        this.grad += (1.0 - t * t) * out.grad;
      };
      return out;
    }

    backward() {
      const topo = [];
      const visited = new Set();
      const build = (v) => {
        if (!visited.has(v)) {
          visited.add(v);
          for (const ch of v._prev) build(ch);
          topo.push(v);
        }
      };
      build(this);
      this.grad = 1.0;
      for (let i = topo.length - 1; i >= 0; i--) {
        topo[i]._backward();
      }
    }
  }

  // Deterministic PRNG (Mulberry32) so reset produces clean reproducible convergence
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const XOR_DATA = [
    { x: [-1.0, -1.0], y: -1.0 },
    { x: [-1.0,  1.0], y:  1.0 },
    { x: [ 1.0, -1.0], y:  1.0 },
    { x: [ 1.0,  1.0], y: -1.0 }
  ];

  let xorUseTanh = true;
  let xorLr = 0.12;
  let xorEpoch = 0;
  let xorLossHistory = [];
  let xorRunning = false;
  let xorRafId = null;
  let xorSeed = 42;
  let xorNet = null;

  function createXorNet(seed, useTanh) {
    const rng = mulberry32(seed);
    const randW = () => (rng() * 2 - 1) * 0.9;
    // Layer 1: 4 neurons taking 2 inputs
    const hidden = Array.from({ length: 4 }, () => ({
      w: [new Value(randW()), new Value(randW())],
      b: new Value(randW() * 0.2)
    }));
    // Output neuron taking 4 inputs
    const out = {
      w: Array.from({ length: 4 }, () => new Value(randW())),
      b: new Value(0.0)
    };
    return {
      useTanh,
      hidden,
      out,
      params() {
        const ps = [];
        for (const n of hidden) {
          ps.push(...n.w, n.b);
        }
        ps.push(...out.w, out.b);
        return ps;
      },
      forwardValue(x) {
        const hActs = hidden.map((n) => {
          let s = n.w[0].mul(x[0]).add(n.w[1].mul(x[1])).add(n.b);
          return this.useTanh ? s.tanh() : s;
        });
        let o = out.b;
        for (let i = 0; i < 4; i++) {
          o = o.add(out.w[i].mul(hActs[i]));
        }
        return this.useTanh ? o.tanh() : o;
      },
      // Fast pure-number forward pass for 60fps 2D heatmap rendering
      forwardFast(x1, x2) {
        const h = new Array(4);
        for (let i = 0; i < 4; i++) {
          const n = hidden[i];
          const s = n.w[0].data * x1 + n.w[1].data * x2 + n.b.data;
          h[i] = this.useTanh ? Math.tanh(s) : s;
        }
        let o = out.b.data;
        for (let i = 0; i < 4; i++) {
          o += out.w[i].data * h[i];
        }
        return this.useTanh ? Math.tanh(o) : Math.max(-2.5, Math.min(2.5, o));
      }
    };
  }

  function evaluateXor() {
    const preds = XOR_DATA.map((d) => xorNet.forwardFast(d.x[0], d.x[1]));
    let loss = 0;
    let correct = 0;
    for (let i = 0; i < XOR_DATA.length; i++) {
      const diff = preds[i] - XOR_DATA[i].y;
      loss += diff * diff;
      if ((preds[i] >= 0 ? 1 : -1) === XOR_DATA[i].y) correct++;
    }
    return { preds, loss, correct };
  }

  function stepXorOnce() {
    const params = xorNet.params();
    for (const p of params) p.grad = 0.0;

    let totalLoss = new Value(0.0);
    for (const d of XOR_DATA) {
      const pred = xorNet.forwardValue(d.x);
      totalLoss = totalLoss.add(pred.sub(d.y).pow(2));
    }

    totalLoss.backward();

    // Gentle gradient clipping so linear-mode (tanh OFF) never explodes to NaN
    const stepLr = xorNet.useTanh ? xorLr : Math.min(xorLr, 0.05);
    for (const p of params) {
      const g = Math.max(-5, Math.min(5, p.grad));
      p.data -= stepLr * g;
    }

    xorEpoch += 1;
    const { loss } = evaluateXor();
    xorLossHistory.push(loss);
    if (xorLossHistory.length > 260) xorLossHistory.shift();
  }

  function resetXor(incrementSeed = false) {
    pauseXor();
    if (incrementSeed) xorSeed = ((xorSeed * 17) + 13) % 997 + 1;
    xorNet = createXorNet(xorSeed, xorUseTanh);
    xorEpoch = 0;
    const { loss } = evaluateXor();
    xorLossHistory = [loss];
    renderXorUI();
  }

  function pauseXor() {
    xorRunning = false;
    if (xorRafId !== null) {
      cancelAnimationFrame(xorRafId);
      xorRafId = null;
    }
    const btn = document.getElementById("xorTrainBtn");
    if (btn) btn.textContent = "▶ Train Live";
  }

  function toggleXorTrain() {
    if (xorRunning) {
      pauseXor();
      return;
    }
    xorRunning = true;
    const btn = document.getElementById("xorTrainBtn");
    if (btn) btn.textContent = "⏸ Pause";

    const loop = () => {
      if (!xorRunning) return;
      for (let k = 0; k < 2; k++) stepXorOnce();
      renderXorUI();
      if (xorEpoch >= 240) {
        pauseXor();
        return;
      }
      xorRafId = requestAnimationFrame(loop);
    };
    xorRafId = requestAnimationFrame(loop);
  }

  function drawXorBoundary() {
    const canvas = document.getElementById("xorBoundaryCanvas");
    if (!canvas || !xorNet) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";

    // Draw smooth decision field on a 72x72 grid
    const N = 72;
    const cellW = W / N;
    const cellH = H / N;
    for (let gy = 0; gy < N; gy++) {
      const x2 = 1.5 - ((gy + 0.5) / N) * 3.0;
      for (let gx = 0; gx < N; gx++) {
        const x1 = -1.5 + ((gx + 0.5) / N) * 3.0;
        const val = Math.max(-1, Math.min(1, xorNet.forwardFast(x1, x2)));
        const t = (val + 1) / 2; // 0 = -1 (sky/blue), 1 = +1 (emerald)
        // Interpolate cleanly between sky blue (#0284c7 / #0ea5e9) and emerald (#059669 / #10b981)
        const r = Math.round((1 - t) * (isLight ? 56 : 14) + t * (isLight ? 16 : 16));
        const g = Math.round((1 - t) * (isLight ? 189 : 116) + t * (isLight ? 185 : 185));
        const b = Math.round((1 - t) * (isLight ? 248 : 184) + t * (isLight ? 129 : 129));
        const alpha = Math.abs(val) < 0.08 ? 0.14 : (isLight ? 0.36 + Math.abs(val) * 0.38 : 0.28 + Math.abs(val) * 0.52);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
        ctx.fillRect(gx * cellW, gy * cellH, cellW + 0.8, cellH + 0.8);
      }
    }

    // Subtle axes at x1=0, x2=0
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.22)" : "rgba(241,245,249,0.2)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw the 4 XOR corners
    const toPx = (x1, x2) => [
      ((x1 + 1.5) / 3.0) * W,
      ((1.5 - x2) / 3.0) * H
    ];

    XOR_DATA.forEach((pt) => {
      const [px, py] = toPx(pt.x[0], pt.x[1]);
      const pred = xorNet.forwardFast(pt.x[0], pt.x[1]);
      const isPos = pt.y > 0;

      // Outer white/dark ring
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = isPos ? "#10b981" : "#0ea5e9";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isLight ? "#0f172a" : "#ffffff";
      ctx.stroke();

      // Label (+1 or -1)
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPos ? "+1" : "-1", px, py);

      // Live prediction pill under corner
      ctx.fillStyle = isLight ? "rgba(255,255,255,0.88)" : "rgba(11,17,32,0.86)";
      ctx.fillRect(px - 28, py + 17, 56, 17);
      ctx.fillStyle = isLight ? "#0f172a" : "#f1f5f9";
      ctx.font = "600 10px ui-monospace, monospace";
      ctx.fillText(`ŷ=${pred >= 0 ? "+" : ""}${pred.toFixed(2)}`, px, py + 26);
    });
  }

  function drawXorLossCurve() {
    const canvas = document.getElementById("xorLossCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isLight ? "#f8fafc" : "#0b1120";
    ctx.fillRect(0, 0, W, H);

    const padL = 38, padR = 14, padT = 14, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxY = Math.max(5.0, ...xorLossHistory);

    // Reference line at Loss = 4.0 (linear collapse ceiling!)
    const y4 = padT + (1 - 4.0 / maxY) * plotH;
    ctx.strokeStyle = "rgba(251, 113, 133, 0.55)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, y4);
    ctx.lineTo(W - padR, y4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#fb7185";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("4.0 (Linear ceiling)", padL + 4, y4 - 4);

    // Axes
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.2)" : "rgba(148,163,184,0.28)";
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.stroke();

    // Y ticks
    ctx.fillStyle = isLight ? "#475569" : "#94a3b8";
    ctx.textAlign = "right";
    [0, 2, 4].forEach((tick) => {
      const y = padT + (1 - tick / maxY) * plotH;
      ctx.fillText(tick.toFixed(0), padL - 6, y + 3);
    });

    // Loss polyline
    if (xorLossHistory.length > 0) {
      ctx.strokeStyle = xorUseTanh ? "#34d399" : "#fb7185";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const denom = Math.max(1, xorLossHistory.length - 1);
      xorLossHistory.forEach((loss, idx) => {
        const x = padL + (idx / denom) * plotW;
        const y = padT + (1 - Math.min(maxY, loss) / maxY) * plotH;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }

  function renderXorUI() {
    const { preds, loss, correct } = evaluateXor();
    document.getElementById("xorEpochVal").textContent = String(xorEpoch);
    document.getElementById("xorLossVal").textContent = loss.toFixed(4);
    document.getElementById("xorAccVal").textContent = `${correct}/4`;

    const tbody = document.querySelector("#xorPredTable tbody");
    if (tbody) {
      tbody.innerHTML = XOR_DATA.map((d, i) => {
        const p = preds[i];
        const ok = (p >= 0 ? 1 : -1) === d.y;
        return `
          <tr>
            <td class="mono">(${d.x[0] > 0 ? "+1" : "-1"}, ${d.x[1] > 0 ? "+1" : "-1"})</td>
            <td class="mono">${d.y > 0 ? "+1" : "-1"}</td>
            <td class="mono">${p >= 0 ? "+" : ""}${p.toFixed(3)}</td>
            <td class="${ok ? "status-ok" : "status-err"}">${ok ? "✓ Right" : "✕ Wrong"}</td>
          </tr>
        `;
      }).join("");
    }

    const diag = document.getElementById("xorDiagnosis");
    if (diag) {
      diag.classList.remove("success", "danger", "info");
      if (!xorUseTanh) {
        diag.classList.add("danger");
        diag.innerHTML = xorEpoch > 15
          ? `<strong>Linear Collapse Proven!</strong> Without <code>tanh()</code>, your 2-layer MLP collapsed into a single straight line <code>w₁x₁ + w₂x₂ + b</code>. Loss is trapped near <code>${loss.toFixed(3)}</code> (~4.0) because no single straight line can separate XOR's diagonal corners!`
          : `<strong>tanh() is OFF (Linear Mode):</strong> Press <strong>▶ Train Live</strong> and watch the loss slam straight into the <code>4.000</code> wall!`;
      } else if (loss < 0.08 && correct === 4) {
        diag.classList.add("success");
        diag.innerHTML = `<strong>XOR Solved (4/4, loss = ${loss.toFixed(4)})!</strong> Because <code>tanh()</code> bends space smoothly, the hidden layer carved a curved corridor separating opposite corners.`;
      } else {
        diag.classList.add("info");
        diag.innerHTML = xorEpoch === 0
          ? `<strong>tanh() is ON:</strong> Press <strong>▶ Train Live</strong> (or <strong>Step +1</strong>) to watch autograd backprop bend the boundary around all 4 XOR corners.`
          : `Training live with <code>tanh()</code> ON (epoch ${xorEpoch}, loss = <code>${loss.toFixed(4)}</code>)… watch the boundary curve!`;
      }
    }

    drawXorBoundary();
    drawXorLossCurve();
  }

  function initXorLab() {
    document.getElementById("xorTanhOnBtn")?.addEventListener("click", () => {
      xorUseTanh = true;
      document.getElementById("xorTanhOnBtn").classList.add("active");
      document.getElementById("xorTanhOffBtn").classList.remove("active");
      resetXor(false);
    });
    document.getElementById("xorTanhOffBtn")?.addEventListener("click", () => {
      xorUseTanh = false;
      document.getElementById("xorTanhOffBtn").classList.add("active");
      document.getElementById("xorTanhOnBtn").classList.remove("active");
      resetXor(false);
    });
    document.getElementById("xorTrainBtn")?.addEventListener("click", toggleXorTrain);
    document.getElementById("xorStepBtn")?.addEventListener("click", () => {
      pauseXor();
      stepXorOnce();
      renderXorUI();
    });
    document.getElementById("xorResetBtn")?.addEventListener("click", () => resetXor(true));
    document.getElementById("xorLrSlider")?.addEventListener("input", (e) => {
      xorLr = parseFloat(e.target.value);
      document.getElementById("xorLrVal").textContent = xorLr.toFixed(2);
    });

    resetXor(false);
  }

  // =========================================================================
  // MODULE 1: COSINE SIMILARITY & SCALE INVARIANCE EXPLORER
  // =========================================================================
  const DOC_VECTORS = [
    { name: "Doc A · Travel Policy",   v: [ 0.92,  0.40], color: "#34d399" },
    { name: "Doc B · Remote Work",     v: [ 0.45,  0.89], color: "#38bdf8" },
    { name: "Doc C · PyTorch Guide",   v: [-0.35,  0.94], color: "#a78bfa" },
    { name: "Doc D · Finance FIN-03",  v: [-0.88, -0.47], color: "#fbbf24" },
    { name: "Doc E · Jollof Recipe",   v: [ 0.30, -0.95], color: "#fb7185" }
  ];

  let cosAngleDeg = 35;
  let cosMag = 1.0;

  function renderCosineLab() {
    const rad = (cosAngleDeg * Math.PI) / 180;
    const q = [Math.cos(rad) * cosMag, Math.sin(rad) * cosMag];
    const qNorm = Math.hypot(q[0], q[1]);

    document.getElementById("cosAngleVal").textContent = `${cosAngleDeg}°`;
    document.getElementById("cosMagVal").textContent = `${cosMag.toFixed(2)}×`;
    document.getElementById("cosQueryVec").textContent = `q = [${q[0].toFixed(2)}, ${q[1].toFixed(2)}]`;
    document.getElementById("cosQueryNorm").textContent = qNorm.toFixed(2);

    const scored = DOC_VECTORS.map((doc) => {
      const dNorm = Math.hypot(doc.v[0], doc.v[1]);
      const dot = doc.v[0] * q[0] + doc.v[1] * q[1];
      const cos = dot / (dNorm * qNorm);
      return { ...doc, dot, dNorm, cos };
    }).sort((a, b) => b.cos - a.cos);

    const list = document.getElementById("cosRankList");
    if (list) {
      list.innerHTML = scored.map((item, idx) => {
        const pct = Math.max(0, Math.min(100, ((item.cos + 1) / 2) * 100));
        return `
          <div class="rank-item ${idx === 0 ? "top-hit" : ""}">
            <div class="rank-top">
              <strong>#${idx + 1} ${item.name}</strong>
              <span class="mono">cos = ${item.cos >= 0 ? "+" : ""}${item.cos.toFixed(4)}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${item.cos < 0 ? "neg" : ""}" style="width: ${pct.toFixed(1)}%"></div>
            </div>
            <div class="rank-meta mono">
              <span>dot(d, q) = ${item.dot >= 0 ? "+" : ""}${item.dot.toFixed(3)}</span>
              <span>‖d‖ = ${item.dNorm.toFixed(2)}</span>
              <span>‖q‖ = ${qNorm.toFixed(2)}</span>
            </div>
          </div>
        `;
      }).join("");
    }

    drawCosineCanvas(q, scored[0]);
  }

  function drawCosineCanvas(q, topDoc) {
    const canvas = document.getElementById("cosCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const unitR = W * 0.34;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isLight ? "#f8fafc" : "#0b1120";
    ctx.fillRect(0, 0, W, H);

    // Unit circle & grid rings
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.12)" : "rgba(148,163,184,0.18)";
    ctx.lineWidth = 1;
    [0.5, 1.0].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, unitR * r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Axes
    ctx.beginPath();
    ctx.moveTo(cx, 12); ctx.lineTo(cx, H - 12);
    ctx.moveTo(12, cy); ctx.lineTo(W - 12, cy);
    ctx.stroke();

    function drawArrow(x, y, color, width, label) {
      const ex = cx + x * unitR;
      const ey = cy - y * unitR;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const ang = Math.atan2(ey - cy, ex - cx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 9 * Math.cos(ang - 0.38), ey - 9 * Math.sin(ang - 0.38));
      ctx.lineTo(ex - 9 * Math.cos(ang + 0.38), ey - 9 * Math.sin(ang + 0.38));
      ctx.closePath();
      ctx.fill();

      if (label) {
        ctx.font = "bold 11px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, ex + Math.cos(ang) * 14, ey + Math.sin(ang) * 14 + 3);
      }
    }

    // Draw document vectors
    DOC_VECTORS.forEach((d, idx) => {
      const isTop = topDoc && topDoc.name === d.name;
      drawArrow(d.v[0], d.v[1], d.color, isTop ? 3.2 : 1.8, `D${idx + 1}`);
    });

    // Draw Query vector (scaled visually up to 1.35x radius so huge magnitudes stay inside canvas)
    const visualScale = Math.min(1.38, Math.hypot(q[0], q[1]) * 0.58 + 0.42);
    const qUnitX = q[0] / Math.hypot(q[0], q[1]);
    const qUnitY = q[1] / Math.hypot(q[0], q[1]);
    drawArrow(
      qUnitX * visualScale,
      qUnitY * visualScale,
      isLight ? "#0f172a" : "#ffffff",
      3.5,
      `q (${cosMag.toFixed(1)}×)`
    );
  }

  function initCosineLab() {
    const angleSlider = document.getElementById("cosAngleSlider");
    const magSlider = document.getElementById("cosMagSlider");
    const canvas = document.getElementById("cosCanvas");

    angleSlider?.addEventListener("input", (e) => {
      cosAngleDeg = parseInt(e.target.value, 10);
      renderCosineLab();
    });
    magSlider?.addEventListener("input", (e) => {
      cosMag = parseFloat(e.target.value);
      renderCosineLab();
    });

    let dragging = false;
    const steerFromPointer = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * canvas.width - canvas.width / 2;
      const y = -(((ev.clientY - rect.top) / rect.height) * canvas.height - canvas.height / 2);
      cosAngleDeg = Math.round((Math.atan2(y, x) * 180) / Math.PI);
      if (angleSlider) angleSlider.value = String(cosAngleDeg);
      renderCosineLab();
    };

    canvas?.addEventListener("pointerdown", (e) => {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      steerFromPointer(e);
    });
    canvas?.addEventListener("pointermove", (e) => {
      if (dragging) steerFromPointer(e);
    });
    canvas?.addEventListener("pointerup", () => { dragging = false; });

    renderCosineLab();
  }

  // =========================================================================
  // MODULE 2: SOFTMAX, TEMPERATURE & +1000 STABILITY
  // =========================================================================
  const SM_TOKENS = ['"Lagos"', '"Abuja"', '"London"', '"Tokyo"'];
  let smLogits = [2.4, 1.5, 0.4, -0.6];
  let smTemp = 1.0;
  let smShift1000 = false;

  function buildSmSliders() {
    const host = document.getElementById("smLogitSliders");
    if (!host) return;
    host.innerHTML = SM_TOKENS.map((tok, i) => `
      <label class="slider-control">
        <div class="slider-top">
          <span>Logit <code>z[${i}]</code> (${tok})</span>
          <strong class="mono" id="smZVal${i}">${smLogits[i].toFixed(1)}</strong>
        </div>
        <input type="range" id="smZSlider${i}" min="-5" max="8" step="0.1" value="${smLogits[i]}" />
      </label>
    `).join("");

    SM_TOKENS.forEach((_, i) => {
      document.getElementById(`smZSlider${i}`)?.addEventListener("input", (e) => {
        smLogits[i] = parseFloat(e.target.value);
        renderSoftmaxLab();
      });
    });
  }

  function renderSoftmaxLab() {
    document.getElementById("smTempVal").textContent = smTemp.toFixed(2);
    const shiftBtn = document.getElementById("smShiftToggleBtn");
    if (shiftBtn) {
      shiftBtn.textContent = smShift1000 ? "⚡ +1000 Shift: ON (OVERFLOW!)" : "⚡ +1000 Shift: OFF";
    }

    const rawZ = smLogits.map((z) => z + (smShift1000 ? 1000 : 0));
    rawZ.forEach((z, i) => {
      const el = document.getElementById(`smZVal${i}`);
      if (el) el.textContent = z.toFixed(1);
    });

    const scaled = rawZ.map((z) => z / smTemp);
    // Naive softmax
    const naiveExps = scaled.map((v) => Math.exp(v));
    const naiveSum = naiveExps.reduce((a, b) => a + b, 0);
    const naiveProbs = naiveExps.map((e) => e / naiveSum);
    const naiveBroken = naiveProbs.some((p) => !Number.isFinite(p));

    // Max-shifted stable softmax
    const m = Math.max(...scaled);
    const stableExps = scaled.map((v) => Math.exp(v - m));
    const stableSum = stableExps.reduce((a, b) => a + b, 0);
    const stableProbs = stableExps.map((e) => e / stableSum);

    const naiveBox = document.getElementById("smNaiveBox");
    naiveBox?.classList.toggle("broken", naiveBroken);
    document.getElementById("smNaiveOut").innerHTML = naiveBroken
      ? `exp(z/T) → [Infinity, Infinity, ...]<br/><strong>Result: [NaN, NaN, NaN, NaN] 💥</strong>`
      : `[${naiveProbs.map((p) => p.toFixed(4)).join(", ")}]`;

    document.getElementById("smStableOut").innerHTML =
      `m = max(z/T) = ${m.toFixed(2)}<br/>[${stableProbs.map((p) => p.toFixed(4)).join(", ")}] ✓`;

    document.getElementById("smFormulaBox").innerHTML =
      `e^(z−m) / Σ e^(z−m) = (e^z · e^−m) / (e^−m · Σ e^z) → <strong>e^−m cancels identically!</strong> Max exponent is clamped at e^0 = 1.0.`;

    const sum = stableProbs.reduce((a, b) => a + b, 0);
    document.getElementById("smSumLabel").textContent = `Sum = ${sum.toFixed(4)}`;

    const bars = document.getElementById("smBars");
    if (bars) {
      bars.innerHTML = SM_TOKENS.map((tok, i) => {
        const pct = stableProbs[i] * 100;
        return `
          <div class="prob-row">
            <div class="prob-top">
              <strong>${tok}</strong>
              <span class="mono">${pct.toFixed(2)}% (p=${stableProbs[i].toFixed(4)})</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${pct.toFixed(2)}%"></div>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  function initSoftmaxLab() {
    buildSmSliders();
    document.getElementById("smTempSlider")?.addEventListener("input", (e) => {
      smTemp = parseFloat(e.target.value);
      renderSoftmaxLab();
    });
    document.getElementById("smShiftToggleBtn")?.addEventListener("click", () => {
      smShift1000 = !smShift1000;
      renderSoftmaxLab();
    });
    document.getElementById("smPresetNormal")?.addEventListener("click", () => {
      smLogits = [2.4, 1.5, 0.4, -0.6];
      smTemp = 1.0;
      smShift1000 = false;
      syncSmInputs();
    });
    document.getElementById("smPresetSharp")?.addEventListener("click", () => {
      smLogits = [2.4, 1.5, 0.4, -0.6];
      smTemp = 0.35;
      syncSmInputs();
    });
    document.getElementById("smPresetFlat")?.addEventListener("click", () => {
      smLogits = [2.4, 1.5, 0.4, -0.6];
      smTemp = 2.2;
      syncSmInputs();
    });
    renderSoftmaxLab();
  }

  function syncSmInputs() {
    const tSlider = document.getElementById("smTempSlider");
    if (tSlider) tSlider.value = String(smTemp);
    smLogits.forEach((v, i) => {
      const s = document.getElementById(`smZSlider${i}`);
      if (s) s.value = String(v);
    });
    renderSoftmaxLab();
  }

  // =========================================================================
  // MODULE 3: CROSS-ENTROPY & LOG-SUM-EXP LAB
  // =========================================================================
  let ceLogits = [1.0, 1.0, 1.0, 1.0];
  let ceTarget = 0;
  let ceExtremeBomb = false;

  function buildCeControls() {
    const pills = document.getElementById("ceTargetPills");
    if (pills) {
      pills.innerHTML = [0, 1, 2, 3].map((idx) => `
        <button class="target-pill ${idx === ceTarget ? "active" : ""}" data-ce-target="${idx}" type="button">Class ${idx}</button>
      `).join("");
      pills.querySelectorAll("[data-ce-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ceTarget = parseInt(btn.getAttribute("data-ce-target"), 10);
          ceExtremeBomb = false;
          pills.querySelectorAll(".target-pill").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderCeLab();
        });
      });
    }

    const host = document.getElementById("ceLogitSliders");
    if (host) {
      host.innerHTML = [0, 1, 2, 3].map((i) => `
        <label class="slider-control">
          <div class="slider-top">
            <span>Class ${i} Logit <code>z[${i}]</code></span>
            <strong class="mono" id="ceZVal${i}">${ceLogits[i].toFixed(1)}</strong>
          </div>
          <input type="range" id="ceZSlider${i}" min="-8" max="8" step="0.1" value="${ceLogits[i]}" />
        </label>
      `).join("");

      [0, 1, 2, 3].forEach((i) => {
        document.getElementById(`ceZSlider${i}`)?.addEventListener("input", (e) => {
          ceExtremeBomb = false;
          ceLogits[i] = parseFloat(e.target.value);
          renderCeLab();
        });
      });
    }
  }

  function drawCeCurve(pTarget, stableLoss) {
    const canvas = document.getElementById("ceCurveCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isLight ? "#f8fafc" : "#0b1120";
    ctx.fillRect(0, 0, W, H);

    const padL = 44, padR = 16, padT = 18, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxY = 6.0;

    // Axes
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.22)" : "rgba(148,163,184,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.stroke();

    // Uniform random baseline ln(4) = 1.3863
    const ln4 = Math.log(4);
    const yLn4 = padT + (1 - ln4 / maxY) * plotH;
    ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, yLn4);
    ctx.lineTo(W - padR, yLn4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "600 10px ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.fillText("ln(4) = 1.386 (random guess)", W - padR - 4, yLn4 - 5);

    // Axis labels
    ctx.fillStyle = isLight ? "#475569" : "#94a3b8";
    ctx.textAlign = "right";
    [0, 2, 4, 6].forEach((v) => {
      const y = padT + (1 - v / maxY) * plotH;
      ctx.fillText(v.toFixed(0), padL - 7, y + 3);
    });
    ctx.textAlign = "center";
    [0, 0.25, 0.5, 0.75, 1.0].forEach((p) => {
      const x = padL + p * plotW;
      ctx.fillText(p.toFixed(2), x, H - 10);
    });

    // Draw -ln(p) curve
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 1; i <= 200; i++) {
      const p = i / 200;
      const loss = Math.min(maxY, -Math.log(p));
      const x = padL + p * plotW;
      const y = padT + (1 - loss / maxY) * plotH;
      if (i === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Current point dot
    const px = padL + Math.max(0.002, Math.min(1, pTarget)) * plotW;
    const py = padT + (1 - Math.min(maxY, stableLoss) / maxY) * plotH;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = stableLoss > 2.0 ? "#fb7185" : "#34d399";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isLight ? "#0f172a" : "#ffffff";
    ctx.stroke();
  }

  function renderCeLab() {
    const activeZ = ceExtremeBomb
      ? [0, 1, 2, 3].map((i) => (i === ceTarget ? -1000 : (i === (ceTarget + 1) % 4 ? 1000 : -1000)))
      : ceLogits;

    activeZ.forEach((v, i) => {
      const el = document.getElementById(`ceZVal${i}`);
      if (el) el.textContent = v.toFixed(1);
    });

    // Stable Log-Sum-Exp
    const m = Math.max(...activeZ);
    const shifted = activeZ.map((z) => z - m);
    const lse = m + Math.log(shifted.reduce((acc, v) => acc + Math.exp(v), 0));
    const logProbY = activeZ[ceTarget] - lse;
    const stableLoss = -logProbY;
    const pTarget = Math.exp(logProbY);

    // Naive -ln(softmax(z)[y])
    const naiveExps = activeZ.map((z) => Math.exp(z - m));
    const naiveP = naiveExps[ceTarget] / naiveExps.reduce((a, b) => a + b, 0);
    const naiveLoss = -Math.log(naiveP);
    const naiveBroken = !Number.isFinite(naiveLoss);

    document.getElementById("ceNaiveBox")?.classList.toggle("broken", naiveBroken);
    document.getElementById("ceNaiveLoss").textContent = naiveBroken ? "Infinity 💥" : naiveLoss.toFixed(4);
    document.getElementById("ceNaiveDetail").textContent = naiveBroken
      ? `p_y underflowed to 0.0 → -ln(0) = ∞!`
      : `p_y = ${naiveP.toFixed(4)}`;

    document.getElementById("ceStableLoss").textContent = stableLoss.toFixed(4);
    document.getElementById("ceStableDetail").textContent = `-(z_y − m − ln Σe^(z−m)) ✓`;
    document.getElementById("ceProbReadout").textContent = `p_y = ${pTarget.toExponential(2)}`;

    const insight = document.getElementById("ceInsightBox");
    if (insight) {
      if (ceExtremeBomb) {
        insight.innerHTML = `<strong>Underflow Crushed!</strong> Even when the model puts <code>-1000</code> on the true class and <code>+1000</code> on a wrong class, <code>p_y</code> underflows to <code>0.0</code> in float64 (crashing naive <code>-ln(p)</code> to <code>Infinity</code>), while Log-Sum-Exp stays cleanly finite at <strong>${stableLoss.toFixed(4)}</strong>!`;
      } else if (Math.abs(stableLoss - Math.log(4)) < 0.03) {
        insight.innerHTML = `<strong>Uniform Random Baseline:</strong> Equal logits give <code>p = 0.25</code> and loss <code>ln(4) = 1.3863</code> — the exact starting loss sanity check you'll verify in Lab 05's Mini GPT!`;
      } else if (pTarget > 0.85) {
        insight.innerHTML = `<strong>Confident &amp; Correct:</strong> <code>p_y = ${(pTarget * 100).toFixed(1)}%</code> produces tiny loss <code>${stableLoss.toFixed(4)}</code> — gradients shrink so weights stop moving.`;
      } else {
        insight.innerHTML = `Notice how <code>-ln(p)</code> stays mild near <code>p = 0.5</code>, then rockets vertically as <code>p → 0</code> to aggressively correct confident errors.`;
      }
    }

    drawCeCurve(pTarget, stableLoss);
  }

  function initCeLab() {
    buildCeControls();
    document.getElementById("cePresetUniform")?.addEventListener("click", () => {
      ceExtremeBomb = false;
      ceLogits = [1.0, 1.0, 1.0, 1.0];
      syncCeSliders();
    });
    document.getElementById("cePresetRight")?.addEventListener("click", () => {
      ceExtremeBomb = false;
      ceLogits = [0, 1, 2, 3].map((i) => (i === ceTarget ? 5.0 : -1.0));
      syncCeSliders();
    });
    document.getElementById("cePresetBomb")?.addEventListener("click", () => {
      ceExtremeBomb = true;
      renderCeLab();
    });
    renderCeLab();
  }

  function syncCeSliders() {
    ceLogits.forEach((v, i) => {
      const s = document.getElementById(`ceZSlider${i}`);
      if (s) s.value = String(v);
    });
    renderCeLab();
  }

  function redrawAllCanvases() {
    drawXorBoundary();
    drawXorLossCurve();
    renderCosineLab();
    renderCeLab();
  }

  // Boot
  initTheme();
  initTabs();
  initXorLab();
  initCosineLab();
  initSoftmaxLab();
  initCeLab();
})();
