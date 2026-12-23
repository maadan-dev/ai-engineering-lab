// AI Engineering Interview Defense Arena — 30 High-Signal Questions (5 per Module)
// Built for active recall out of your own brain (not passive multiple-choice!).
// Practice explaining out loud or writing 3 bullet points BEFORE revealing the Senior Rubric.

window.AI_LAB_INTERVIEW = [
  // ================= MODULE 1: MATH, LOSSES & AUTOGRAD =================
  {
    id: "iq-1",
    module: 1,
    topic: "Math & Autograd",
    difficulty: "Core",
    question: "Why do we subtract max(logits) inside softmax, and why does that NOT change the output probabilities?",
    rubric: [
      "Large logits (e.g., 1000) overflow exp(1000) to Infinity -> Infinity / Infinity = NaN.",
      "Subtracting M = max(z) shifts the largest exponent to 0 (exp(0) = 1.0) and all others <= 0.",
      "Mathematically, exp(z_i - M) / sum(exp(z_j - M)) factors out exp(-M) in numerator and denominator, which cancels identically."
    ],
    modelAnswer: "Without shifting, large logits like 1000 overflow float64 in exp(1000) to Infinity, producing NaN. Subtracting M = max(logits) clamps the largest exponent to 0 so every exp(z - M) is safely in (0, 1]. The probabilities stay mathematically identical because exp(-M) factors out of both numerator and denominator and cancels out.",
    followUp: "What happens if logits are [-1000, -1001] instead of [+1000, +1001]?"
  },
  {
    id: "iq-2",
    module: 1,
    topic: "Math & Autograd",
    difficulty: "Core",
    question: "Why do real ML frameworks compute Cross-Entropy via Log-Sum-Exp instead of -log(softmax(z)[y])?",
    rubric: [
      "When the model is confidently wrong (e.g., wrong class = +1000, true class = -1000), softmax probability p_y underflows to 0.0.",
      "Computing -log(0.0) crashes to Infinity (and breaks gradients).",
      "Log-Sum-Exp computes -(z_y - M - log(sum(exp(z - M)))) directly in log-space, returning a clean finite loss (e.g., 2000.0)."
    ],
    modelAnswer: "If the model is confidently wrong, softmax(z)[y] underflows to 0.0 in floating-point arithmetic, causing -log(0.0) = Infinity. Log-Sum-Exp stays in log-space as -(z_y - M - log(sum(exp(z - M)))), keeping both the loss and gradients finite even for extreme logits.",
    followUp: "What initial Cross-Entropy loss should an untrained classifier over V=100 classes start near?"
  },
  {
    id: "iq-3",
    module: 1,
    topic: "Math & Autograd",
    difficulty: "Core",
    question: "Why does Cosine Similarity beat raw Dot Product for text embeddings, and what are the exact shapes in docs @ query?",
    rubric: [
      "Raw dot product scales with vector magnitude (length), so longer vectors artificially dominate ranking.",
      "Cosine similarity divides by ||d|| * ||q||, measuring pure angular direction (scale-invariant in [-1, 1]).",
      "For N=48 docs of dim D=384: (48, 384) @ (384,) contracts inner dim 384 -> output shape (48,)."
    ],
    modelAnswer: "Cosine similarity divides the dot product by both vector norms so it measures directional alignment regardless of vector length (scale invariance). For N documents of dimension D, (N, D) @ (D,) contracts the inner D dimension and produces shape (N,) — one similarity score per document.",
    followUp: "If you L2-normalize all vectors once at index time, what simplifies at query time?"
  },
  {
    id: "iq-4",
    module: 1,
    topic: "Math & Autograd",
    difficulty: "Core",
    question: "Why must autograd accumulate gradients with `+=` instead of `=`, and why must we zero gradients every epoch?",
    rubric: [
      "When one variable feeds into multiple downstream branches (e.g., x + x or residual connections), multivariable chain rule sums all path derivatives (`+=`). Using `=` overwrites earlier paths.",
      "Because `+=` accumulates across backward passes, forgetting to reset `p.grad = 0.0` before the next step mixes old stale gradients with new ones."
    ],
    modelAnswer: "If a node is used in more than one branch of a computation graph, the multivariable chain rule requires summing the gradient contributions from every path (`+=`); plain `=` would overwrite earlier paths. Because `.grad` accumulates with `+=`, we must reset every parameter's gradient to 0 before each training step so previous steps don't corrupt the new update.",
    followUp: "Why do we traverse the computation graph in reverse topological order during `.backward()`?"
  },
  {
    id: "iq-5",
    module: 1,
    topic: "Math & Autograd",
    difficulty: "Core",
    question: "Why can't a 2-layer MLP solve XOR if you remove `tanh()` (or ReLU) from every neuron?",
    rubric: [
      "Without a non-linear activation, stacking linear layers collapses algebraically: W2(W1 x + b1) + b2 = W_eff x + b_eff — still a single linear equation (one straight line).",
      "XOR's positive corners (-1,+1), (+1,-1) and negative corners (-1,-1), (+1,+1) are not linearly separable by any single straight line.",
      "Non-linearities like tanh() bend space so hidden neurons can carve a curved region separating opposite corners."
    ],
    modelAnswer: "A composition of linear functions is still linear — removing `tanh()` collapses a 2-layer MLP into a single hyperplane `w·x + b`. Since XOR's diagonal corners cannot be separated by one straight line, loss stalls at a linear ceiling (~4.0). Non-linear activations bend the representation space so the network can separate XOR.",
    followUp: "Why does `tanh()` saturate for very large inputs like +10, and what happens to its derivative `1 - tanh^2(x)`?"
  },

  // ================= MODULE 2: AGENTS, TOOLS & SECURITY =================
  {
    id: "iq-6",
    module: 2,
    topic: "Agents & Tools",
    difficulty: "Core",
    question: "Strip away all AI hype: what actually IS an AI agent at the code level?",
    rubric: [
      "A bounded `for`/`while` loop (`1 .. max_steps`) maintaining a `messages` history list.",
      "At each step, the LLM receives `messages` + tool schemas and decides either to emit a tool call or a final answer.",
      "If a tool is called, the host validates args, runs the deterministic Python function, appends the observation to `messages`, and loops again."
    ],
    modelAnswer: "At the code level, an AI agent is just a bounded loop around a `messages` list where an LLM repeatedly chooses between calling a registered tool (whose schema is in the prompt) or returning a final answer. When a tool runs, its output is appended as an observation so the model can reason over real results on the next iteration.",
    followUp: "When should you build a deterministic pipeline instead of an autonomous agent loop?"
  },
  {
    id: "iq-7",
    module: 2,
    topic: "Agents & Tools",
    difficulty: "Core",
    question: "Why is parsing math with Python's `ast` module mandatory instead of calling `eval(expression)` in an agent calculator tool?",
    rubric: [
      "Raw `eval()` executes arbitrary Python code (imports, file reads, shell commands).",
      "Prompt injection (malicious user input or poisoned retrieved docs) can trick an LLM into passing `__import__('os').system(...)` into the tool.",
      "An `ast` whitelist ONLY allows safe math nodes (`Constant`, `BinOp`, `UnaryOp`) and rejects `Call`, `Name`, `Attribute` before anything executes."
    ],
    modelAnswer: "Raw `eval()` turns prompt injection into Remote Code Execution because an attacker can trick the LLM into generating arbitrary Python code like `__import__('os').system(...)`. Parsing with `ast.parse(..., mode='eval')` and walking a strict whitelist of numeric constants and math operators blocks function calls, attributes, and variable names before any execution happens.",
    followUp: "What subtle Python bug happens if you only check `isinstance(node.value, (int, float))` without excluding `bool`?"
  },
  {
    id: "iq-8",
    module: 2,
    topic: "Agents & Tools",
    difficulty: "Core",
    question: "What should your agent loop do when the LLM hallucinates a nonexistent tool name or passes invalid arguments?",
    rubric: [
      "Never raise an unhandled Python exception that crashes the service.",
      "Validate inputs with Pydantic (and check registry membership), catch both validation and runtime errors.",
      "Feed a structured error observation (`{'ok': False, 'error': '...'}`) back into `messages` so the LLM sees what failed and can self-correct on the next turn."
    ],
    modelAnswer: "Never crash the loop with a KeyError or ValidationError. Catch missing tools, Pydantic validation failures, and runtime exceptions, and append a structured error observation (`{'ok': False, 'error': '...'}`) back into `messages`. That keeps the service alive and lets the model self-correct on the next iteration.",
    followUp: "Why do we STILL need a hard `max_steps` cap even when error recovery works?"
  },
  {
    id: "iq-9",
    module: 2,
    topic: "Agents & Tools",
    difficulty: "Production",
    question: "What are the 3 most common ways tool-calling agents fail in production, and how do you mitigate each?",
    rubric: [
      "Infinite retry loops / runaway token bills -> hard `max_steps` cap + token/timeout budgets.",
      "Bad tool schemas or hallucinated arguments -> strict Pydantic validation + clear docstrings/descriptions + structured error feedback.",
      "Silent failures / undebuggable multi-step behavior -> structured JSON execution traces (`tracer.py`) logging every tool call, args, observation, and latency."
    ],
    modelAnswer: "Production agents typically fail via (1) infinite loops/cost blowups (mitigated with hard `max_steps` and timeouts), (2) invalid/hallucinated tool arguments or skipped tools (mitigated with Pydantic validation, explicit system prompt rules, and structured error observations), and (3) opaque multi-step bugs (mitigated by logging full per-step JSON traces).",
    followUp: "In LangGraph, why does `State` use `Annotated[list[AnyMessage], operator.add]` instead of a plain `list`?"
  },
  {
    id: "iq-10",
    module: 2,
    topic: "Agents & Tools",
    difficulty: "Production",
    question: "How does a 2-stage LLM pipeline (like extraction -> generation) reduce hallucinations compared to a single prompt?",
    rubric: [
      "Stage 1 extracts strictly grounded structured facts (e.g., JSON schema at temperature 0.0) directly from source text.",
      "Stage 2 generates the final response constrained ONLY to those extracted facts, rather than improvising freely from raw messy text.",
      "Separating extraction from generation makes each stage independently testable and auditable."
    ],
    modelAnswer: "Splitting into Stage 1 (deterministic structured fact extraction at temperature 0) and Stage 2 (constrained generation using only verified extracted facts) stops the model from blending retrieval with creative rewriting. It also lets you unit-test and inspect the intermediate JSON contract directly.",
    followUp: "Why should you retry HTTP 429/503 with exponential backoff, but NEVER retry HTTP 400 or 401?"
  },

  // ================= MODULE 3: HYBRID RAG, VECTOR DBS & EVALS =================
  {
    id: "iq-11",
    module: 3,
    topic: "RAG & Retrieval",
    difficulty: "Core",
    question: "Why does pure Dense (embedding) retrieval struggle with exact codes like `FIN-03` or `ERR-4092`, and how does Hybrid Search + RRF fix it?",
    rubric: [
      "Dense embeddings compress text into semantic meaning vectors; rare IDs/SKUs/error codes don't carry rich semantic context and get split into arbitrary subword tokens.",
      "BM25 (sparse lexical search) matches exact tokens and weights rare terms high via IDF.",
      "Reciprocal Rank Fusion (`1 / (60 + rank)`) combines Dense and BM25 rankings using ONLY rank positions, avoiding the headache of normalizing incompatible score scales."
    ],
    modelAnswer: "Dense embeddings capture semantic meaning (synonyms) well, but rare exact codes like `FIN-03` or SKUs have weak semantic signal and get blurred. BM25 excels at exact rare-token matching via IDF weighting. RRF (`sum(1 / (k + rank))` with `k=60`) fuses both ranked lists purely by rank position — no fragile score normalization needed.",
    followUp: "Why is `k_rrf = 60` added to the denominator instead of just computing `1 / rank`?"
  },
  {
    id: "iq-12",
    module: 3,
    topic: "RAG & Retrieval",
    difficulty: "Core",
    question: "Explain the architectural difference between a Bi-Encoder (stage 1) and a Cross-Encoder Reranker (stage 2).",
    rubric: [
      "Bi-Encoder encodes query and document SEPARATELY into vectors so document vectors can be pre-computed and indexed once (fast millisecond ANN search over millions of chunks).",
      "Cross-Encoder concatenates `[query, document]` together and runs full token-to-token self-attention across both — much higher accuracy, but cannot be pre-indexed.",
      "Therefore: use Bi-Encoder + BM25 to pull Top-20 fast, then Cross-Encoder to rerank only those 20 into Top-5."
    ],
    modelAnswer: "A bi-encoder embeds queries and documents independently, allowing offline pre-indexing and millisecond search across millions of chunks, at the cost of no token-level interaction between query and doc. A cross-encoder processes `(query, doc)` jointly with full cross-attention for far better ranking accuracy, but is too slow for 100k docs — so we retrieve Top-20 with bi-encoder/BM25 and rerank only those 20.",
    followUp: "When is a cross-encoder reranker NOT worth its added latency?"
  },
  {
    id: "iq-13",
    module: 3,
    topic: "RAG & Retrieval",
    difficulty: "Core",
    question: "What is the difference between Recall@5 and MRR@5, and why do slice-based metrics matter more than one overall average?",
    rubric: [
      "Recall@5 measures the fraction of all ground-truth relevant chunks that appear anywhere in the top 5 (ignores rank order inside top 5).",
      "MRR@5 (Mean Reciprocal Rank) averages `1 / rank` of the FIRST relevant hit (rank 1 -> 1.0, rank 2 -> 0.5, miss -> 0.0), rewarding putting the right chunk at the very top.",
      "A single overall average can look fine (e.g., 82%) while completely hiding a 20% collapse on `exact_code` or `multi_hop` queries."
    ],
    modelAnswer: "Recall@5 checks what share of relevant documents made it into the top 5 regardless of position, whereas MRR@5 measures `1 / rank` of the first relevant hit so rank 1 scores twice as high as rank 2. Slice-based evaluation (`semantic` vs. `exact_code` vs. `unanswerable`) exposes targeted failure modes that an overall average hides.",
    followUp: "Why do we need an `unanswerable` query slice in every RAG evaluation set?"
  },
  {
    id: "iq-14",
    module: 3,
    topic: "RAG & Retrieval",
    difficulty: "Core",
    question: "Why do we chunk documents section-first with a word/token overlap fallback instead of blindly slicing every 500 characters?",
    rubric: [
      "Fixed character slicing cuts mid-sentence/mid-table and separates headings from their policy rules.",
      "Section-first chunking preserves coherent semantic units and attaches rich metadata (`doc_id`, `section`, `category`) for filtering.",
      "An overlap fallback ensures very long sections never silently overflow the embedding model's context window while preserving boundary context across sub-chunks."
    ],
    modelAnswer: "Blind fixed-size slicing splits sentences and detaches headings from their content. Section-first chunking preserves logical document structure and metadata, while a max-length fallback splitter with overlap prevents long sections from being truncated by the embedding model without losing context at chunk boundaries.",
    followUp: "What happens if your chunks are too tiny (30 words) vs. too huge (2,000 words)?"
  },
  {
    id: "iq-15",
    module: 3,
    topic: "RAG & Retrieval",
    difficulty: "Production",
    question: "When does an ANN index like HNSW (FAISS/Qdrant) actually become necessary over brute-force NumPy cosine similarity?",
    rubric: [
      "Brute-force `(N, D) @ (D,)` is exact (100% recall) and takes <5 ms for thousands to ~50k vectors — don't over-engineer tiny corpora!",
      "At hundreds of thousands to millions of vectors (or high QPS + metadata filtering + persistence), O(N*D) linear scans become too slow.",
      "HNSW trades a tiny bit of exact recall (~98–99%) for logarithmic-like millisecond search speed."
    ],
    modelAnswer: "For small corpora (hundreds to tens of thousands of chunks), brute-force NumPy dot product is exact, trivial, and finishes in milliseconds. Once you scale to hundreds of thousands or millions of vectors — or need concurrent traffic, persistence, and filtered search — Approximate Nearest Neighbor indexes like HNSW become necessary to keep latency low.",
    followUp: "Why does pre-filtering vs. post-filtering by metadata matter in a vector database?"
  },

  // ================= MODULE 4: PYTORCH, TRAINING LOOPS & MLFLOW =================
  {
    id: "iq-16",
    module: 4,
    topic: "PyTorch & Training",
    difficulty: "Core",
    question: "What exact bugs happen if you forget `optimizer.zero_grad()`, forget `model.eval()`, or forget `with torch.no_grad():`?",
    rubric: [
      "Forgetting `optimizer.zero_grad()`: PyTorch accumulates `.grad` across batches, corrupting updates with stale gradients from prior steps.",
      "Forgetting `model.eval()`: Dropout keeps randomly dropping neurons during validation/inference (noisy worse accuracy) and BatchNorm updates running stats.",
      "Forgetting `torch.no_grad()`: PyTorch builds the full autograd graph during eval, wasting huge RAM/VRAM and slowing validation down."
    ],
    modelAnswer: "Forgetting `zero_grad()` accumulates gradients from previous batches and destabilizes training. Forgetting `model.eval()` leaves Dropout active and lets BatchNorm mutate running statistics during validation. Forgetting `torch.no_grad()` builds unnecessary autograd computation graphs during evaluation, wasting memory and compute.",
    followUp: "Why is `clip_grad_norm_` commonly placed between `loss.backward()` and `optimizer.step()`?"
  },
  {
    id: "iq-17",
    module: 4,
    topic: "PyTorch & Training",
    difficulty: "Core",
    question: "Why is 'overfit a single tiny batch to near-zero loss' the very first sanity check ML engineers run on a new model?",
    rubric: [
      "A 16-example batch takes seconds to run and should easily drop to loss < 0.05.",
      "If the model CANNOT memorize 16 examples, there is guaranteed to be a bug in data labels, loss function, disconnected gradients, learning rate, or tensor shapes.",
      "Saves hours of wasted GPU training on a broken pipeline."
    ],
    modelAnswer: "If a neural network can't memorize 16 training examples down to near-zero loss in seconds, something fundamental is broken (wrong loss, detached tensors, label mismatch, or bad learning rate). It's the fastest possible end-to-end proof that data, forward pass, backward pass, and optimizer updates actually work before scaling up.",
    followUp: "Why should you NEVER apply `softmax` at the end of `forward()` when using `nn.CrossEntropyLoss`?"
  },
  {
    id: "iq-18",
    module: 4,
    topic: "PyTorch & Training",
    difficulty: "Core",
    question: "Looking at train-loss vs. val-loss curves, how do you immediately distinguish underfitting from overfitting — and what fixes each?",
    rubric: [
      "Underfitting: BOTH train_loss and val_loss stay high -> increase model capacity, train longer, tune LR up, or reduce excessive regularization.",
      "Overfitting: train_loss keeps dropping while val_loss flattens or RISES -> add dropout, weight decay (AdamW), more/better data, early stopping, or shrink model.",
      "Never tune hyperparameters on the untouched `test` split — touch `test` ONCE at the end."
    ],
    modelAnswer: "Underfitting shows high train AND high validation loss — fix it by increasing capacity, reducing regularization, or adjusting learning rate/epochs. Overfitting shows train loss falling while validation loss rises — fix it with dropout, weight decay, early stopping, or more training data. Only evaluate on the held-out test set once at the very end.",
    followUp: "What data leakage bug happens if you build your tokenizer vocabulary or scaler on the full dataset before splitting?"
  },
  {
    id: "iq-19",
    module: 4,
    topic: "PyTorch & Training",
    difficulty: "Core",
    question: "Why is Macro-F1 more honest than raw accuracy on imbalanced multi-class datasets?",
    rubric: [
      "If 90% of samples belong to Class 0, a dumb model that ALWAYS predicts Class 0 gets 90% accuracy.",
      "Macro-F1 computes precision/recall F1 for EACH class separately and takes the unweighted mean across classes.",
      "A collapsed minority class scores F1 = 0.0 and drags Macro-F1 way down, exposing the failure immediately."
    ],
    modelAnswer: "On imbalanced data, a model that predicts only the majority class can score 85–95% raw accuracy while completely ignoring rare classes. Macro-F1 computes F1 per class and averages them equally, so any ignored class scores 0.0 and immediately exposes the collapse.",
    followUp: "Why do we inspect the 'top 10 highest-confidence mistakes' during error analysis?"
  },
  {
    id: "iq-20",
    module: 4,
    topic: "PyTorch & Training",
    difficulty: "Core",
    question: "When batching variable-length text sequences in PyTorch, why do we need `attention_mask` during mean pooling?",
    rubric: [
      "Shorter sentences in a batch are padded with `<pad>` tokens (ID 0) to match the longest sentence in that batch.",
      "If you average across ALL positions including padding, short sentences get diluted by fake pad vectors.",
      "Multiplying embeddings by `attention_mask` (1 for real, 0 for pad) and dividing by `mask.sum()` averages ONLY real tokens."
    ],
    modelAnswer: "Shorter sequences in a batch are padded to match the longest sequence. Without masking, padding embeddings dilute the mean vector of short sentences. Multiplying by `attention_mask` (1 for real tokens, 0 for pad) and dividing by the count of real tokens computes an exact unpolluted mean.",
    followUp: "Why is dynamic padding per batch faster than padding the entire dataset to 512 tokens upfront?"
  },

  // ================= MODULE 5: BPE TOKENIZERS & MINI GPT =================
  {
    id: "iq-21",
    module: 5,
    topic: "Transformers & BPE",
    difficulty: "Core",
    question: "Why do LLMs struggle to count the 'r's in 'strawberry' or reverse strings — how does BPE tokenization explain it?",
    rubric: [
      "LLMs do NOT see individual characters; BPE merges frequent byte/character pairs into whole subword token IDs (e.g., `'straw'` + `'berry'`).",
      "The model only receives opaque integer IDs (`[496, 19772]`) and has to infer spelling indirectly from training statistics rather than inspecting letters."
    ],
    modelAnswer: "BPE compresses frequent character sequences into single integer token IDs like `'straw'` and `'berry'`. Because the Transformer receives token IDs rather than raw characters, counting letters inside a single fused token requires memorizing spelling patterns rather than simply scanning characters.",
    followUp: "Why does byte-level BPE (starting from 256 raw UTF-8 bytes) guarantee zero `<unk>` tokens even on emojis or Yoruba text?"
  },
  {
    id: "iq-22",
    module: 5,
    topic: "Transformers & BPE",
    difficulty: "Core",
    question: "In Scaled Dot-Product Attention, why do we divide Q @ K.T by sqrt(d_k) before softmax?",
    rubric: [
      "If Q and K elements have variance 1, their dot product sum over d_k terms has variance `d_k` (grows large as head dimension grows).",
      "Huge raw dot products push softmax into extreme one-hot saturation where gradients vanish close to 0.",
      "Dividing by `sqrt(d_k)` restores unit variance (~1.0), keeping softmax smooth and gradients healthy."
    ],
    modelAnswer: "The dot product of two d_k-dimensional unit-variance vectors has variance d_k. For large head sizes, huge scores saturate softmax into near-one-hot distributions with vanishing gradients. Dividing by sqrt(d_k) keeps the variance at ~1 so gradients flow cleanly during training.",
    followUp: "What are the exact tensor shapes at each step of multi-head attention for (B=2, T=16, C=64, nh=4)?"
  },
  {
    id: "iq-23",
    module: 5,
    topic: "Transformers & BPE",
    difficulty: "Core",
    question: "In causal self-attention, why MUST we fill future positions with `-inf` BEFORE softmax instead of multiplying by `0` AFTER softmax?",
    rubric: [
      "Softmax normalizes across the entire row so probabilities sum to 1.",
      "Setting future logits to `-inf` BEFORE softmax makes `exp(-inf) = 0`, so the remaining past/present weights cleanly sum to 1.0.",
      "Zeroing AFTER softmax breaks the probability distribution (row no longer sums to 1) AND leaks future tokens into the softmax denominator!"
    ],
    modelAnswer: "Setting future positions to `-inf` before softmax forces `exp(-inf) = 0`, so future tokens contribute zero to the denominator and the remaining past/present attention weights still sum cleanly to 1. Zeroing after softmax both leaks future magnitude through the denominator and breaks normalization.",
    followUp: "How do you write an automated unit test that proves your causal mask has zero future-token leakage?"
  },
  {
    id: "iq-24",
    module: 5,
    topic: "Transformers & BPE",
    difficulty: "Core",
    question: "Why do residual connections (`x = x + sublayer(x)`) and LayerNorm make deep Transformers trainable?",
    rubric: [
      "Residual connections create an unobstructed gradient highway during backprop (derivative of `x + f(x)` is `1 + f'(x)`), preventing vanishing gradients across many layers.",
      "LayerNorm stabilizes activation mean/variance per token vector so signals don't explode or collapse between blocks."
    ],
    modelAnswer: "Residual connections add a direct gradient highway (`d(x + f(x))/dx = 1 + f'(x)`), letting gradients flow cleanly all the way back to early layers without vanishing. LayerNorm normalizes each token's feature vector to stable mean and variance so deep stacks stay numerically well-behaved.",
    followUp: "What is the difference between Pre-LN (`x + attn(ln(x))`) and Post-LN (`ln(x + attn(x))`)?"
  },
  {
    id: "iq-25",
    module: 5,
    topic: "Transformers & BPE",
    difficulty: "Core",
    question: "How do Temperature and Top-K sampling change autoregressive text generation?",
    rubric: [
      "Temperature divides logits `z / T` before softmax: low T (<1) sharpens toward greedy/deterministic outputs; high T (>1) flattens probabilities for more randomness/creativity.",
      "Top-K masks all tokens outside the K highest logits to `-inf` before softmax so the model never samples bizarre long-tail garbage tokens."
    ],
    modelAnswer: "Dividing logits by Temperature `T` controls sharpness: `T < 1` makes the model sharper and more deterministic, while `T > 1` flattens the distribution for higher diversity. Top-K sets everything below the top K logits to `-inf` before softmax, cutting off the noisy low-probability tail.",
    followUp: "Why must `generate()` crop `idx` to the last `block_size` tokens on every step?"
  },

  // ================= MODULE 6: LORA, FINE-TUNING & PRODUCTION MLOPS =================
  {
    id: "iq-26",
    module: 6,
    topic: "LoRA & MLOps",
    difficulty: "Core",
    question: "Using exact dimensions (W in R^{4096 x 4096}, rank r=8), explain how LoRA slashes trainable parameters AND why B starts at 0 while A starts random.",
    rubric: [
      "Full W has 4096 * 4096 = 16,777,216 parameters. LoRA freezes W and learns ΔW = B @ A with A=(8, 4096) and B=(4096, 8) -> 65,536 params (256x reduction!).",
      "Initializing B = 0 and A = random Gaussian ensures ΔW = B @ A = 0 at step 0, so fine-tuning starts from the exact pretrained model without corrupting it, while non-zero A breaks symmetry so gradients flow into B immediately."
    ],
    modelAnswer: "Instead of updating all 16.78M entries of a 4096×4096 matrix, LoRA freezes W and trains low-rank factors A (8×4096) and B (4096×8) — just 65,536 parameters (a 256× reduction). Initializing B to zeros and A randomly guarantees ΔW = BA = 0 at step 0 (preserving pretrained behavior) while keeping non-zero gradients flowing into B.",
    followUp: "What happens if BOTH A and B are initialized to zero?"
  },
  {
    id: "iq-27",
    module: 6,
    topic: "LoRA & MLOps",
    difficulty: "Core",
    question: "What is the difference between LoRA and QLoRA, and what trade-off does 4-bit NF4 quantization introduce?",
    rubric: [
      "LoRA keeps frozen base weights in FP16/BF16 and trains small FP16 adapters.",
      "QLoRA quantizes the frozen base model down to 4-bit NormalFloat (NF4) + double quantization + paged optimizers, cutting VRAM ~4x so a 7B model fits on a free 16 GB Colab T4.",
      "Trade-off: slightly slower training (dequantizing 4-bit weights on the fly during forward/backward) and a tiny quantization approximation error."
    ],
    modelAnswer: "LoRA trains low-rank adapters on top of an FP16/BF16 frozen base model, whereas QLoRA compresses the frozen base weights into 4-bit NF4 precision so much larger models fit on consumer/free GPUs like a 16 GB T4. The trade-off is slower step speed from on-the-fly dequantization and minor precision loss.",
    followUp: "Can LoRA adapter weights (`B @ A`) be merged back into `W` after training for zero extra inference latency?"
  },
  {
    id: "iq-28",
    module: 6,
    topic: "LoRA & MLOps",
    difficulty: "Production",
    question: "When should you NOT fine-tune an LLM (use Prompting or RAG instead), and when does fine-tuning actually pay off?",
    rubric: [
      "Do NOT fine-tune to inject frequently changing facts/policies (use RAG — instant updates, citations, lower hallucination) or before measuring a prompted baseline.",
      "Fine-tuning (LoRA) pays off when you need strict consistent output formatting/style, domain-specific tone/classification, or distilling a big model's behavior into a cheap fast 1B–3B model.",
      "Always benchmark zero-shot/few-shot base model FIRST on a held-out eval set."
    ],
    modelAnswer: "Don't fine-tune for changing knowledge or company policies — RAG updates instantly and cites sources. Fine-tuning pays off for consistent behavior: strict JSON schemas, specialized classification/tone, or shrinking latency/cost by teaching a small 1B–3B model a narrow task — and only after proving it beats a prompted baseline.",
    followUp: "Why is train/eval duplicate leakage especially dangerous when fine-tuning an LLM on structured JSON?"
  },
  {
    id: "iq-29",
    module: 6,
    topic: "LoRA & MLOps",
    difficulty: "Production",
    question: "Explain the 3 behavioral ML test types (Minimum Functionality, Invariance, Directional) with concrete examples.",
    rubric: [
      "Minimum Functionality (MFT): simple clear cases the model MUST get right (e.g., 'I was charged twice' -> department='billing').",
      "Invariance (INV): perturbing irrelevant noise (extra spaces, ALL CAPS, typos) must NOT change the predicted output.",
      "Directional (DIR): changing a meaningful signal MUST shift prediction in a predictable direction (e.g., adding 'unauthorized login / hacked' must raise priority to 'high' & escalation=True)."
    ],
    modelAnswer: "Minimum Functionality tests verify basic obvious inputs work; Invariance tests verify noisy irrelevant changes (whitespace, casing) leave predictions unchanged; Directional tests verify meaningful input changes shift the output in the expected direction (e.g., adding a security breach raises priority to high).",
    followUp: "How do you run FastAPI ML contract & behavioral tests fast on free CPU GitHub Actions CI without downloading a 3 GB LLM?"
  },
  {
    id: "iq-30",
    module: 6,
    topic: "LoRA & MLOps",
    difficulty: "Production",
    question: "Why does `train_lora` mask loss on prompt tokens (computing loss ONLY on assistant completion tokens)?",
    rubric: [
      "During SFT, you want the model to learn how to produce the right ASSISTANT answer, not waste capacity memorizing the user's input prompt or system instructions.",
      "Setting prompt token target IDs to `-100` tells PyTorch `CrossEntropyLoss(ignore_index=-100)` to skip them in the loss and gradient calculation."
    ],
    modelAnswer: "Masking user/system prompt tokens with `ignore_index=-100` ensures cross-entropy loss and gradients are computed strictly on the assistant's target completion tokens, so the adapter focuses 100% on generating accurate responses rather than memorizing input prompts.",
    followUp: "What goes wrong if you apply a different chat template at inference time than the one used during SFT?"
  }
];
