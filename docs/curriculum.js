// Verified AI Engineering Lab Curriculum
// Anchored on Hugging Face LLM Course & Hugging Face AI Agents Course
// Interleaved with 3Blue1Brown, Andrej Karpathy (Zero to Hero), DeepLearning.AI, and Made With ML
// Every external URL verified HTTP 200.

window.AI_LAB_CONFIG = {
  repoUrl: "https://github.com/maadan-dev/ai-engineering-lab",
  pagesUrl: "https://maadan-dev.github.io/ai-engineering-lab/",
  storageKey: "ai_engineering_lab_progress_v1"
};

window.AI_LAB_CURRICULUM = [
  // =========================================================================
  // MODULE 1: Foundations — Math to Transformers Intuition
  // =========================================================================
  {
    id: "mod-1",
    number: 1,
    phase: "Phase 1 · Foundations",
    title: "Math & Transformer Intuition",
    subtitle: "Connect your Mathematics foundation directly to vectors, backprop, attention, and Hugging Face Transformers.",
    labFolder: "labs/01-math-for-ai",
    outcome: "No-magic intuition for embeddings, softmax, cross-entropy, backpropagation, and attention — backed by a pure NumPy/Python implementation.",
    gateQuestions: [
      {
        q: "Why does subtracting max(logits) inside softmax prevent overflow without changing output probabilities?",
        a: "Multiplying numerator and denominator by exp(-M) cancels out mathematically, while keeping the largest exponent at 0 so exp(...) never overflows to infinity."
      },
      {
        q: "In retrieval, what are the exact array shapes in policy_embeddings @ question_embedding for N=48 sections and D=384 dims?",
        a: "(48, 384) @ (384,) contracts the inner 384 dimension and returns shape (48,) — one dot product score per policy section."
      },
      {
        q: "What is the key architectural difference between Encoder-only (BERT), Decoder-only (GPT/Llama), and Encoder-Decoder (T5) models?",
        a: "Encoders use bidirectional self-attention (great for embeddings/classification); Decoders use causal masked attention (great for text generation); Encoder-Decoders do sequence-to-sequence mapping like translation."
      }
    ],
    steps: [
      {
        id: "m1-s1",
        code: "1.1",
        title: "Vectors, Matrices & Dot Products Refresher",
        platform: "3Blue1Brown",
        platformKey: "3b1b",
        type: "study",
        duration: "35 min",
        cert: null,
        intro: "Your B.Sc. in Mathematics is a genuine unfair advantage in AI Engineering. Before diving into LLMs, reconnect geometric linear algebra (dot products as alignment, matrices as linear transformations) directly to how embeddings and neural network layers multiply numbers.",
        focusPoints: [
          "See why a dot product measures directional alignment — the exact core of cosine similarity in RAG.",
          "Visualize matrix multiplication (N, D) @ (D,) as projecting every row vector onto a query direction simultaneously.",
          "Notice how matrix rank explains why low-rank factorization (LoRA) works later in Module 6."
        ],
        primaryLink: {
          label: "Watch Dot Products & Duality (3Blue1Brown)",
          url: "https://www.3blue1brown.com/lessons/dot-products/"
        },
        extraLinks: [
          { label: "Vectors, what even are they?", url: "https://www.3blue1brown.com/lessons/vectors/" },
          { label: "Matrix Multiplication as Composition", url: "https://www.3blue1brown.com/lessons/matrix-multiplication/" }
        ]
      },
      {
        id: "m1-s2",
        code: "1.2",
        title: "Neural Networks, Gradient Descent & Backprop (Visual)",
        platform: "3Blue1Brown",
        platformKey: "3b1b",
        type: "study",
        duration: "45 min",
        cert: null,
        intro: "Build rock-solid visual intuition for what 'training a model' actually means: defining a loss surface, computing partial derivatives via the chain rule (backpropagation), and nudging weights downhill with gradient descent.",
        focusPoints: [
          "Understand weights and biases as parameters shaping a high-dimensional function.",
          "See why backpropagation is simply the multivariable chain rule applied efficiently backwards through a computation graph.",
          "Pay attention to why gradients accumulate when one parameter influences multiple downstream nodes."
        ],
        primaryLink: {
          label: "Watch Backpropagation Visually (3Blue1Brown)",
          url: "https://www.3blue1brown.com/lessons/backpropagation/"
        },
        extraLinks: [
          { label: "Ch. 1: But what is a Neural Network?", url: "https://www.3blue1brown.com/lessons/neural-networks/" },
          { label: "Ch. 2: Gradient Descent", url: "https://www.3blue1brown.com/lessons/gradient-descent/" },
          { label: "Ch. 4: Backpropagation Calculus", url: "https://www.3blue1brown.com/lessons/backpropagation-calculus/" }
        ]
      },
      {
        id: "m1-s3",
        code: "1.3",
        title: "But What Is a GPT? Visual Intro to Transformers",
        platform: "3Blue1Brown",
        platformKey: "3b1b",
        type: "study",
        duration: "30 min",
        cert: null,
        intro: "The single clearest visual walkthrough of modern LLMs on the internet. Watch how raw text becomes tokens, embeddings, contextual vectors, logits, and softmax next-token probabilities.",
        focusPoints: [
          "Trace a prompt from text -> token IDs -> embedding vectors -> Transformer blocks -> final unembedding logits.",
          "Understand how temperature reshapes softmax probabilities during sampling.",
          "Notice that LLMs are next-token predictors all the way down — chat, coding, and agents emerge from this loop."
        ],
        primaryLink: {
          label: "Watch Visual Intro to GPT (3Blue1Brown)",
          url: "https://www.3blue1brown.com/lessons/gpt/"
        },
        extraLinks: []
      },
      {
        id: "m1-s4",
        code: "1.4",
        title: "Attention in Transformers, Step-by-Step",
        platform: "3Blue1Brown",
        platformKey: "3b1b",
        type: "study",
        duration: "30 min",
        cert: null,
        intro: "Demystify Queries (Q), Keys (K), Values (V), and causal masking visually so that when you code Q @ K.T / sqrt(d_k) in Module 5, every single matrix dimension makes total sense.",
        focusPoints: [
          "Think of Keys as 'what information this token advertises' and Queries as 'what context this token is looking for'.",
          "See why dot products between Q and K produce an attention pattern matrix over previous tokens.",
          "Watch how causal masking forces future tokens to -infinity before softmax so models can't cheat during training."
        ],
        primaryLink: {
          label: "Watch Attention Step-by-Step (3Blue1Brown)",
          url: "https://www.3blue1brown.com/lessons/attention/"
        },
        extraLinks: [
          { label: "Bonus: How Might LLMs Store Facts? (MLPs)", url: "https://www.3blue1brown.com/lessons/mlp/" }
        ]
      },
      {
        id: "m1-s5",
        code: "1.5",
        title: "HF LLM Course — Ch. 1: Transformer Models & Architectures",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "60 min",
        cert: "hf-llm",
        intro: "Start your anchored Hugging Face LLM Course! Now that you have visual intuition from 3Blue1Brown, Chapter 1 maps those mechanics onto real Hugging Face workflows: pipelines, encoder vs. decoder architectures, inference mechanics, and model limitations.",
        focusPoints: [
          "Work through Sections 1.1 through 1.10 sequentially using Hugging Face's built-in Next button.",
          "Distinguish Encoder-only (embeddings/NER), Decoder-only (chat/generation), and Encoder-Decoder architectures.",
          "Pay special attention to Section 1.8 (Inference with LLMs: prefill vs. decode, KV cache, sampling parameters)."
        ],
        primaryLink: {
          label: "Start HF LLM Course — Chapter 1.1",
          url: "https://huggingface.co/learn/llm-course/chapter1/1"
        },
        extraLinks: [
          { label: "Ch. 0: Environment Setup", url: "https://huggingface.co/learn/llm-course/chapter0/1" },
          { label: "Ch. 1.6: Transformer Architectures", url: "https://huggingface.co/learn/llm-course/chapter1/6" },
          { label: "Ch. 1.8: Inference with LLMs", url: "https://huggingface.co/learn/llm-course/chapter1/8" }
        ]
      },
      {
        id: "m1-s6",
        code: "1.6",
        title: "HF LLM Course — Ch. 1 Certification Quiz",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "15 min",
        cert: "hf-llm",
        intro: "Lock in your first official milestone toward the free Hugging Face LLM Course Certificate. Make sure you're logged into your Hugging Face account before submitting so your score is recorded.",
        focusPoints: [
          "Answer from understanding without looking back first — any miss reveals an intuition gap to review immediately.",
          "Confirm your Hugging Face account is signed in so your progress counts toward certification."
        ],
        primaryLink: {
          label: "Take Chapter 1 Certification Exam",
          url: "https://huggingface.co/learn/llm-course/chapter1/11"
        },
        extraLinks: []
      },
      {
        id: "m1-s7",
        code: "1.7",
        title: "Build Lab 01: Math for AI & Mini Autograd Engine",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "2–4 days (bite-sized)",
        cert: null,
        intro: "Time to turn theory into permanent muscle memory. Open labs/01-math-for-ai in your editor and implement vectorized cosine similarity, numerically stable softmax, cross-entropy loss, and a scalar backpropagation engine (Value) in pure Python & NumPy — zero PyTorch, zero solution code.",
        focusPoints: [
          "Write every first draft yourself; use Karpathy's micrograd lecture ONLY as a conceptual companion for Part D.",
          "Verify your autograd engine against numerical finite differences within 1e-5.",
          "Commit your working code, passing pytest suite, and completed notes.md before moving to Module 2."
        ],
        primaryLink: {
          label: "Watch Karpathy Lecture 1 (micrograd companion)",
          url: "https://www.youtube.com/watch?v=VMj-3S1tku0"
        },
        extraLinks: [
          { label: "Karpathy micrograd GitHub (reference)", url: "https://github.com/karpathy/micrograd" }
        ],
        buildSpec: {
          folder: "labs/01-math-for-ai",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/01-math-for-ai/README.md",
          goal: "Implement cosine similarity, numerically stable softmax, cross-entropy loss, and a scalar autograd engine from scratch in pure Python & NumPy.",
          deliverables: [
            "similarity.py — vectorized cosine_similarity_matrix (no loops, zero-vector safe) + top_k_indices",
            "activations.py — numerically stable 1D/2D softmax with temperature scaling",
            "losses.py — log-sum-exp cross-entropy loss verified against ln(V) on uniform logits",
            "autograd.py — scalar Value class (+, *, **, -, /, tanh) with topological .backward() and gradient accumulation (+=)",
            "train_toy_mlp.py — tiny 2-layer MLP trained with vanilla SGD on a 4-point dataset",
            "tests/test_math_lab.py + notes.md"
          ],
          constraints: [
            "Allowed: Python stdlib, numpy, pytest. Forbidden: torch, tensorflow, jax, scikit-learn, scipy.",
            "No Python for-loops over N inside cosine_similarity_matrix or softmax.",
            "Autograd gradients must match finite differences (f(x+h)-f(x-h))/(2h) within 1e-5 even when x is reused (x * x + x)."
          ],
          checklist: [
            "All pytest unit tests pass (shapes, overflow stability, zero-vector safety, uniform loss = ln(V))",
            "Autograd matches finite-difference gradients within 1e-5 on multi-branch graphs",
            "Toy MLP loss converges clearly toward 0",
            "Completed notes.md & answered all 4 Verbal Defense questions out loud"
          ],
          defenseQuestions: [
            "Why do we subtract max(logits) inside softmax, and why doesn't that change output probabilities?",
            "What does cross-entropy loss equal when a model assigns p=0.01 vs p=0.90 to the right token?",
            "Why does grad += ... matter in backpropagation instead of grad = ...?",
            "What are the exact shapes at every line of cosine_similarity_matrix when N=48 and D=384?"
          ]
        }
      }
    ]
  },

  // =========================================================================
  // MODULE 2: Applied AI Engineering — AI Agents & Tool Use
  // =========================================================================
  {
    id: "mod-2",
    number: 2,
    phase: "Phase 2 · Applied AI Systems",
    title: "AI Agents & Tool Calling",
    subtitle: "Master the Thought–Action–Observation loop from scratch before adopting smolagents & LangGraph.",
    labFolder: "labs/02-agent-from-scratch",
    outcome: "You can build a reliable pure-Python tool-calling agent with guardrails and traces — and know exactly when to use frameworks vs. plain code.",
    gateQuestions: [
      {
        q: "Strip away the buzzwords: what actually is an AI agent in Python code?",
        a: "A bounded while-loop that sends conversation history + tool schemas to an LLM, dispatches requested tool calls, appends structured observations back into the messages list, and stops on a final answer or max_steps cap."
      },
      {
        q: "Why should a failed tool call return a structured error observation instead of crashing the agent loop?",
        a: "Returning the error message (e.g., invalid argument or unknown tool) as an observation lets the LLM self-correct on the next iteration instead of failing the user's request outright."
      },
      {
        q: "When should you prefer a deterministic workflow over an autonomous agent?",
        a: "Whenever the steps are predictable and known upfront (e.g., fixed 2-stage extraction -> scoring). Workflows are cheaper, faster, easier to test, and less prone to looping failures."
      }
    ],
    steps: [
      {
        id: "m2-s1",
        code: "2.1",
        title: "HF Agents Course — Unit 0: Setup & Onboarding",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "20 min",
        cert: "hf-agents",
        intro: "Start your anchored Hugging Face AI Agents Course! Completing Units 0–4 earns your first free Hugging Face Certificate early in this roadmap for massive momentum — and directly covers one of the highest-demand internship skills.",
        focusPoints: [
          "Review the two certification tiers (Fundamentals after Unit 1 quiz, Certificate of Excellence after Unit 4 GAIA project).",
          "Create/verify your Hugging Face account and generate a free HF API token (keep it in .env, never in Git)."
        ],
        primaryLink: {
          label: "Open HF Agents Course — Unit 0 Onboarding",
          url: "https://huggingface.co/learn/agents-course/unit0/onboarding"
        },
        extraLinks: [
          { label: "Unit 0 Welcome Page", url: "https://huggingface.co/learn/agents-course/unit0/introduction" }
        ]
      },
      {
        id: "m2-s2",
        code: "2.2",
        title: "HF Agents Course — Unit 1: Agents, Messages & Tools",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "45 min",
        cert: "hf-agents",
        intro: "Demystify how an LLM 'calls a tool': the LLM never actually executes Python — it simply emits structured text/JSON matching a tool schema injected via its chat template and special tokens.",
        focusPoints: [
          "Study how system prompts, special tokens, and chat templates format tool definitions for the model.",
          "Understand why clear tool descriptions and strict parameter schemas matter more than fancy prompts.",
          "Complete Quick Quizzes 1 & 2 along the way."
        ],
        primaryLink: {
          label: "Read Unit 1: What Is an Agent?",
          url: "https://huggingface.co/learn/agents-course/unit1/what-are-agents"
        },
        extraLinks: [
          { label: "Messages & Special Tokens", url: "https://huggingface.co/learn/agents-course/unit1/messages-and-special-tokens" },
          { label: "What Are Tools?", url: "https://huggingface.co/learn/agents-course/unit1/tools" }
        ]
      },
      {
        id: "m2-s3",
        code: "2.3",
        title: "HF Agents Course — Unit 1: Thought–Action–Observation Loop",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "50 min",
        cert: "hf-agents",
        intro: "Learn the ReAct (Reason + Act) cycle and inspect the 'Dummy Agent Library' — seeing a minimal agent built without heavy abstractions makes everything click immediately.",
        focusPoints: [
          "Trace one complete cycle: Thought (LLM reasoning) -> Action (stop sequence + tool JSON) -> Observation (your Python code runs the tool and feeds the output back).",
          "Notice how stop sequences prevent the LLM from hallucinating fake tool observations."
        ],
        primaryLink: {
          label: "Read Thought–Action–Observation Cycle",
          url: "https://huggingface.co/learn/agents-course/unit1/agent-steps-and-structure"
        },
        extraLinks: [
          { label: "Dummy Agent Library Walkthrough", url: "https://huggingface.co/learn/agents-course/unit1/dummy-agent-library" }
        ]
      },
      {
        id: "m2-s4",
        code: "2.4",
        title: "HF Agents Course — Unit 1 Tutorial & Final Quiz",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "45 min",
        cert: "hf-agents",
        intro: "Run the Unit 1 guided tutorial and pass the Unit 1 Final Quiz to unlock your first HF Agents Fundamentals milestone.",
        focusPoints: [
          "Run the Unit 1 tutorial to see a working agent end-to-end.",
          "Complete the Unit 1 Final Quiz while logged into your Hugging Face account."
        ],
        primaryLink: {
          label: "Open Unit 1 First Agent Tutorial",
          url: "https://huggingface.co/learn/agents-course/unit1/tutorial"
        },
        extraLinks: [
          { label: "Take Unit 1 Final Quiz", url: "https://huggingface.co/learn/agents-course/unit1/final-quiz" }
        ]
      },
      {
        id: "m2-s5",
        code: "2.5",
        title: "Build Lab 02: Pure-Python Tool-Calling Agent",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "3–5 days (bite-sized)",
        cert: null,
        intro: "Before touching LangGraph or smolagents in Unit 2, build your own production-disciplined agent loop in pure Python (labs/02-agent-from-scratch). Once you write the loop, schema validation, error recovery, and trace logger yourself, every agent framework becomes transparent.",
        focusPoints: [
          "Zero agent frameworks allowed — just Pydantic + raw LLM client (Groq / HF Inference / OpenAI-compatible).",
          "Build 3 deterministic tools (safe AST calculator — never eval()!, local notes search, and a typed converter/stats tool).",
          "Test hallucinated tools, bad arguments, unsafe inputs, and max_steps cutoff offline with a mock LLM."
        ],
        primaryLink: {
          label: "Open Lab 02 Spec on GitHub",
          url: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/02-agent-from-scratch/README.md"
        },
        extraLinks: [
          { label: "Lab 02B: 8 Offline HTTP & LLM API Drills (GitHub)", url: "https://github.com/maadan-dev/ai-engineering-lab/tree/main/labs/02b-http-api-drills" }
        ],
        buildSpec: {
          folder: "labs/02-agent-from-scratch",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/02-agent-from-scratch/README.md",
          goal: "Build a zero-framework ReAct/tool-calling agent loop in pure Python with 3 deterministic tools, Pydantic argument validation, max_steps guardrails, error recovery, and JSON trace logging.",
          deliverables: [
            "tools.py — Tool registry + 3 deterministic tools (safe AST calculator, local markdown search_notes, typed converter/date tool) with Pydantic schemas",
            "agent.py — run_agent(question, max_steps=6) loop handling final answers, unknown tools, validation errors, and max_steps termination",
            "tracer.py — Structured JSON execution trace saved per run (steps, args, tool output, duration, stop reason)",
            "cli.py — Clean CLI runner + sample_notes/ folder",
            "tests/test_agent.py — Offline mock-LLM pytest suite + notes.md"
          ],
          constraints: [
            "Forbidden: langchain, langgraph, llama-index, smolagents, crewai, autogen, raw eval().",
            "Never crash the loop on bad tool args or unknown tool names — return a structured error observation so the LLM can recover.",
            "Never commit .env or API keys; include .env.example."
          ],
          checklist: [
            "Solves 3+ multi-step live queries via CLI and saves readable JSON traces",
            "Offline mock-LLM pytest suite passes (single-step, multi-step, hallucinated tool, invalid args, unsafe math input, max_steps)",
            "Zero agent framework packages in requirements.txt",
            "Completed notes.md with 1 real live failure you debugged"
          ],
          defenseQuestions: [
            "Strip away all hype: what actually is an AI agent at the code level?",
            "Why is returning a structured error observation better than raising an unhandled Python exception?",
            "What are the 3 most common production failure modes of tool-calling agents?",
            "When should you build a deterministic workflow instead of an autonomous agent loop?"
          ]
        }
      },
      {
        id: "m2-s6",
        code: "2.6",
        title: "HF Agents Course — Unit 2: smolagents & LangGraph",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "90 min",
        cert: "hf-agents",
        intro: "Now that you built an agent from scratch in Lab 02, Unit 2 will feel crystal clear. Compare CodeAgents (smolagents — writing Python code as actions) against stateful graph orchestration (LangGraph).",
        focusPoints: [
          "Focus deeply on Unit 2.1 (smolagents: CodeAgent vs ToolCallingAgent) and Unit 2.3 (LangGraph: state, nodes, conditional edges).",
          "Skim Unit 2.2 (LlamaIndex) if curious, or complete the quizzes you want — keep momentum high toward Unit 3.",
          "Compare each framework directly against the raw while-loop you wrote in Lab 02."
        ],
        primaryLink: {
          label: "Open Unit 2.1: smolagents Framework",
          url: "https://huggingface.co/learn/agents-course/unit2/smolagents/introduction"
        },
        extraLinks: [
          { label: "Unit 2.1: Code Agents", url: "https://huggingface.co/learn/agents-course/unit2/smolagents/code_agents" },
          { label: "Unit 2.3: LangGraph Framework", url: "https://huggingface.co/learn/agents-course/unit2/langgraph/introduction" }
        ]
      },
      {
        id: "m2-s7",
        code: "2.7",
        title: "DeepLearning.AI — AI Agents in LangGraph (+ MCP)",
        platform: "DeepLearning.AI",
        platformKey: "dlai",
        type: "study",
        duration: "90 min",
        cert: null,
        intro: "Cement production agent patterns with Harrison Chase & Andrew Ng: state persistence, human-in-the-loop interrupts, and structured multi-step graphs — plus the modern Model Context Protocol (MCP) standard for connecting tools cleanly.",
        focusPoints: [
          "Watch how state persistence and human-in-the-loop checkpoints make agents safe for real enterprise actions.",
          "Notice how LangGraph starts by building a tiny agent from scratch — identical to what you already proved in Lab 02!",
          "Optionally follow up with Anthropic's MCP short course to understand standardized tool servers."
        ],
        primaryLink: {
          label: "Open AI Agents in LangGraph (DeepLearning.AI)",
          url: "https://www.deeplearning.ai/courses/ai-agents-in-langgraph"
        },
        extraLinks: [
          { label: "Bonus: MCP — Build Rich-Context AI Apps", url: "https://www.deeplearning.ai/courses/mcp-build-rich-context-ai-apps-with-anthropic" }
        ]
      }
    ]
  },

  // =========================================================================
  // MODULE 3: Production Hybrid RAG, Vector DBs & Evals (+ HF Agents Cert!)
  // =========================================================================
  {
    id: "mod-3",
    number: 3,
    phase: "Phase 2 · Applied AI Systems",
    title: "Hybrid RAG, Vector DBs & Evals",
    subtitle: "Upgrade beyond in-memory NumPy RAG to HNSW vector DBs, BM25+RRF hybrid search, cross-encoder rerankers, and earn your HF Agents Certificate.",
    labFolder: "labs/03-hybrid-rag-eval",
    outcome: "Production-grade retrieval & evaluation mastery + your official Hugging Face AI Agents Certificate.",
    gateQuestions: [
      {
        q: "Why does pure dense embedding search struggle with exact identifiers like 'FIN-03', and how does BM25 + RRF solve it?",
        a: "Dense embeddings capture semantic paraphrases but compress rare exact tokens; BM25 scores exact term frequency/IDF matches, and Reciprocal Rank Fusion (1/(k+rank)) merges both rankings cleanly without needing incompatible similarity scores to be normalized."
      },
      {
        q: "Explain bi-encoder retrieval vs. cross-encoder reranking — why use both in a 2-stage pipeline?",
        a: "Bi-encoders embed queries and docs independently so doc vectors can be pre-computed (fast over millions of chunks, lower precision). Cross-encoders read (query, chunk) jointly with full cross-attention (much higher precision, too slow for whole corpus) — so bi-encoder fetches top-20 fast and cross-encoder reranks top-20 to top-5."
      },
      {
        q: "What is the difference between Recall@5 and MRR@5?",
        a: "Recall@5 measures what fraction of ground-truth relevant chunks appeared anywhere in the top 5; MRR@5 (Mean Reciprocal Rank) rewards ranking the first relevant chunk at position 1 (score 1.0) vs position 5 (score 0.2)."
      }
    ],
    steps: [
      {
        id: "m3-s1",
        code: "3.1",
        title: "DeepLearning.AI — Vector Databases & Hybrid Search",
        platform: "DeepLearning.AI",
        platformKey: "dlai",
        type: "study",
        duration: "75 min",
        cert: null,
        intro: "In company-policy-rag, 48 chunks fit easily in a 74 KB NumPy matrix. Learn what happens at 100,000+ chunks: HNSW approximate nearest neighbor indexes, metadata pre-filtering, and dense + sparse hybrid search.",
        focusPoints: [
          "Understand the speed vs. recall trade-off of HNSW graphs compared to brute-force exact search.",
          "See how metadata filtering (e.g., department='Finance', region='NG') restricts vector search cleanly.",
          "Pay close attention to hybrid search combining BM25 lexical scores with dense vector similarity."
        ],
        primaryLink: {
          label: "Open Vector Databases Course (DeepLearning.AI)",
          url: "https://www.deeplearning.ai/courses/vector-databases-embeddings-applications"
        },
        extraLinks: []
      },
      {
        id: "m3-s2",
        code: "3.2",
        title: "HF LLM Course — Ch. 5.6: Semantic Search with FAISS",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "40 min",
        cert: "hf-llm",
        intro: "Stay anchored on the Hugging Face LLM Course by mastering Chapter 5's crown jewel: building a fast FAISS vector index directly on top of Hugging Face Datasets.",
        focusPoints: [
          "See how datasets.add_faiss_index() indexes dense embeddings and queries nearest neighbors in milliseconds.",
          "Notice how mean pooling turns token-level Transformer outputs into a single sentence embedding vector."
        ],
        primaryLink: {
          label: "Open HF LLM Ch. 5.6: Semantic Search with FAISS",
          url: "https://huggingface.co/learn/llm-course/chapter5/6"
        },
        extraLinks: [
          { label: "Ch. 5.1: Datasets Library Overview", url: "https://huggingface.co/learn/llm-course/chapter5/1" }
        ]
      },
      {
        id: "m3-s3",
        code: "3.3",
        title: "HF Agents Course — Unit 3: Agentic RAG",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "60 min",
        cert: "hf-agents",
        intro: "Combine Modules 2 and 3: instead of blindly retrieving once on a raw user question, give your agent a retrieval tool so it can rewrite queries, retrieve across multiple topics, and verify whether it actually found enough evidence.",
        focusPoints: [
          "Compare static single-shot RAG (like v1 company-policy-rag) against Agentic RAG (iterative query reformulation + multi-step lookup).",
          "Think about how Agentic RAG would handle cross-policy questions like Q11 from your take-home!"
        ],
        primaryLink: {
          label: "Open HF Agents Unit 3: Agentic RAG",
          url: "https://huggingface.co/learn/agents-course/unit3/agentic-rag/introduction"
        },
        extraLinks: [
          { label: "Unit 3: Agentic RAG Deep-Dive", url: "https://huggingface.co/learn/agents-course/unit3/agentic-rag/agentic-rag" },
          { label: "Companion: Building Agentic RAG (DeepLearning.AI)", url: "https://www.deeplearning.ai/courses/building-agentic-rag-with-llamaindex" }
        ]
      },
      {
        id: "m3-s4",
        code: "3.4",
        title: "Observability & Evaluation for RAG and Agents",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "60 min",
        cert: "hf-agents",
        intro: "Real AI engineers never ship on vibes. Learn how to trace agent steps, measure retrieval vs. generation errors separately, and build repeatable evaluation harnesses.",
        focusPoints: [
          "Separate Retrieval failures (the right chunk wasn't fetched) from Generation failures (the right chunk was fetched, but the LLM misread or refused it).",
          "Understand Recall@k, MRR, Context Relevance, Faithfulness/Groundedness, and Answer Relevance.",
          "Pair HF Bonus Unit 2 with DeepLearning.AI's Evaluating & Debugging GenAI short course."
        ],
        primaryLink: {
          label: "Open HF Bonus Unit 2: Agent Observability & Eval",
          url: "https://huggingface.co/learn/agents-course/bonus-unit2/what-is-agent-observability-and-evaluation"
        },
        extraLinks: [
          { label: "Evaluating & Debugging GenAI (DeepLearning.AI)", url: "https://www.deeplearning.ai/courses/evaluating-debugging-generative-ai" }
        ]
      },
      {
        id: "m3-s5",
        code: "3.5",
        title: "Build Lab 03: Hybrid RAG + Reranker + Eval Harness",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "3–5 days (bite-sized)",
        cert: null,
        intro: "Build the v2 RAG architecture you talked about in your interview prep! Combine BM25 + persistent dense vector search using your own Reciprocal Rank Fusion (RRF) implementation, add a local cross-encoder reranker, and prove with numbers when each upgrade helps.",
        focusPoints: [
          "Include exact codes/IDs (like ERR-4092, FIN-03) and long >512-token sections in your corpus to stress-test sub-chunking and hybrid search.",
          "Implement RRF yourself in pure Python so the math is transparent.",
          "Publish an honest benchmark_report.md comparing Dense vs. Hybrid vs. Hybrid+Rerank across slices and p50/p95 latency."
        ],
        primaryLink: {
          label: "Open Lab 03 Spec on GitHub",
          url: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/03-hybrid-rag-eval/README.md"
        },
        extraLinks: [],
        buildSpec: {
          folder: "labs/03-hybrid-rag-eval",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/03-hybrid-rag-eval/README.md",
          goal: "Build a persistent Hybrid RAG (BM25 + Dense + RRF) + Cross-Encoder Reranker pipeline and quantitatively benchmark all 3 retrieval modes across semantic, exact-code, multi-hop, and unanswerable slices.",
          deliverables: [
            "corpus/ (15-30 docs including exact IDs & long sections) + dataset/eval_set.jsonl (25+ labeled queries)",
            "ingest.py — Section-first chunking with overlap fallback + persistent vector store (Qdrant local/Chroma/FAISS) + BM25 index",
            "retriever.py — Unified interface for dense, hybrid (hand-coded RRF), and hybrid_rerank (local Cross-Encoder)",
            "evaluate.py — Computes Recall@5, MRR@5 (overall + per slice) and p50/p95 latency",
            "benchmark_report.md + tests/test_rrf_and_chunking.py + notes.md"
          ],
          constraints: [
            "Code Reciprocal Rank Fusion (RRF) yourself in Python (no opaque black-box wrapper).",
            "Vector store must persist to disk and support metadata filtering.",
            "Do not commit binary DB files or .env secrets."
          ],
          checklist: [
            "Chunking tests verify overlap and max-token bounds on long sections",
            "RRF unit tests verify exact fusion scores and tie-breaking",
            "benchmark_report.md compares dense vs. hybrid vs. hybrid_rerank across slices and latencies",
            "Honest failure analysis documents where reranking helped and where latency outweighed gains"
          ],
          defenseQuestions: [
            "Why does pure dense search struggle with exact codes, and how does BM25 + RRF solve it without score normalization?",
            "Explain bi-encoder vs. cross-encoder architecture and why stage-1 + stage-2 retrieval is standard.",
            "What is the difference between Recall@5 and MRR@5, and why do slice metrics matter?",
            "When does HNSW become necessary over brute-force NumPy cosine similarity?"
          ]
        }
      },
      {
        id: "m3-s6",
        code: "3.6",
        title: "HF Agents Course — Unit 4: GAIA Project & Earn Certificate!",
        platform: "Hugging Face Agents",
        platformKey: "hf-agents",
        type: "study",
        duration: "3–4 hrs",
        cert: "hf-agents",
        intro: "Big milestone! Put everything from Units 1–3 and Labs 02–03 together to build, evaluate, and submit your final agent to the GAIA benchmark and earn your official free Hugging Face AI Agents Certificate of Excellence.",
        focusPoints: [
          "Read Unit 4 carefully to understand the GAIA benchmark format and evaluation endpoint.",
          "Start simple, inspect every failed question trace, and iterate on tools & prompts systematically.",
          "Claim your certificate and add it to your portfolio, LinkedIn, and CV!"
        ],
        primaryLink: {
          label: "Start Unit 4 Final Project (HF Agents)",
          url: "https://huggingface.co/learn/agents-course/unit4/introduction"
        },
        extraLinks: [
          { label: "Unit 4 Hands-On Guide", url: "https://huggingface.co/learn/agents-course/unit4/hands-on" },
          { label: "Claim Your Certificate of Excellence", url: "https://huggingface.co/learn/agents-course/unit4/get-your-certificate" }
        ]
      }
    ]
  },

  // =========================================================================
  // MODULE 4: Under the Hood — PyTorch Training Loops & MLflow
  // =========================================================================
  {
    id: "mod-4",
    number: 4,
    phase: "Phase 3 · Deep Learning Internals",
    title: "HF Internals, PyTorch & MLflow",
    subtitle: "Strip away high-level wrappers, write manual PyTorch training loops, read learning curves, and track every run in MLflow.",
    labFolder: "labs/04-pytorch-mlflow",
    outcome: "You can train, debug, diagnose underfitting/overfitting, and track real PyTorch models without guessing.",
    gateQuestions: [
      {
        q: "Why is 'overfit a single tiny batch to near-zero loss' the first debugging sanity check in deep learning?",
        a: "If a model cannot memorize 16 examples, there is almost certainly a bug in your shapes, loss function, labels, learning rate, or gradient flow — catching it in 10 seconds saves hours of useless training."
      },
      {
        q: "What exact bug occurs if you forget optimizer.zero_grad() inside a PyTorch training loop?",
        a: "PyTorch accumulates gradients by default (.grad += ...), so gradients from previous batches keep summing up forever, corrupting weight updates and destabilizing training."
      },
      {
        q: "How do train_loss and val_loss curves distinguish underfitting from overfitting?",
        a: "Underfitting: both train_loss and val_loss stay high/flat. Overfitting: train_loss keeps falling cleanly while val_loss bottoms out and starts climbing."
      }
    ],
    steps: [
      {
        id: "m4-s1",
        code: "4.1",
        title: "HF LLM Course — Ch. 2: Behind the Pipeline, Models & Tokenizers",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "60 min",
        cert: "hf-llm",
        intro: "Return to the Hugging Face LLM Course and peel open pipeline(). Inspect exactly how AutoTokenizer produces input_ids and attention_mask, how AutoModel outputs raw hidden states and logits, and how padding handles variable-length batches.",
        focusPoints: [
          "Work through Sections 2.1 to 2.6 in sequence.",
          "Inspect tensor shapes at every stage: input_ids (B, T) -> hidden_states (B, T, H) -> logits (B, num_labels).",
          "Understand why attention_mask is required whenever you batch sentences of different lengths."
        ],
        primaryLink: {
          label: "Open HF LLM Ch. 2.2: Behind the Pipeline",
          url: "https://huggingface.co/learn/llm-course/chapter2/2"
        },
        extraLinks: [
          { label: "Ch. 2.3: Models", url: "https://huggingface.co/learn/llm-course/chapter2/3" },
          { label: "Ch. 2.4: Tokenizers", url: "https://huggingface.co/learn/llm-course/chapter2/4" },
          { label: "Ch. 2.5: Handling Multiple Sequences", url: "https://huggingface.co/learn/llm-course/chapter2/5" }
        ]
      },
      {
        id: "m4-s2",
        code: "4.2",
        title: "HF LLM Course — Ch. 2 Quiz & Ch. 3: Data Prep + Trainer API",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "60 min",
        cert: "hf-llm",
        intro: "Finish Chapter 2's quiz, then enter Chapter 3 to learn dynamic padding (DataCollatorWithPadding), dataset mapping, and how Hugging Face's Trainer structures supervised fine-tuning.",
        focusPoints: [
          "Complete the Chapter 2 End-of-Chapter Quiz first.",
          "Understand why dynamic batch-level padding is much faster than padding the whole dataset to the single longest sentence.",
          "Read Ch. 3.1 to 3.3 carefully so you understand what Trainer automates before writing it by hand next."
        ],
        primaryLink: {
          label: "Start HF LLM Ch. 3.1: Fine-Tuning a Model",
          url: "https://huggingface.co/learn/llm-course/chapter3/1"
        },
        extraLinks: [
          { label: "Ch. 2.9: End-of-Chapter Quiz", url: "https://huggingface.co/learn/llm-course/chapter2/9" },
          { label: "Ch. 3.2: Processing the Data", url: "https://huggingface.co/learn/llm-course/chapter3/2" },
          { label: "Ch. 3.3: Fine-Tuning with Trainer API", url: "https://huggingface.co/learn/llm-course/chapter3/3" }
        ]
      },
      {
        id: "m4-s3",
        code: "4.3",
        title: "HF LLM Course — Ch. 3.4 & 3.5: Full PyTorch Loop & Learning Curves",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "60 min",
        cert: "hf-llm",
        intro: "This is one of the highest-ROI lessons in the entire Hugging Face course: throw away Trainer and write the raw PyTorch training loop line-by-line, then learn to read learning curves like an experienced ML engineer.",
        focusPoints: [
          "Trace every line of the loop: model.train(), zero_grad(), forward, loss.backward(), optimizer.step(), scheduler.step().",
          "Study Section 3.5 (Understanding Learning Curves) to diagnose high bias vs. high variance vs. bad learning rate.",
          "Complete the Chapter 3 Quiz when finished."
        ],
        primaryLink: {
          label: "Open HF LLM Ch. 3.4: A Full Training Loop",
          url: "https://huggingface.co/learn/llm-course/chapter3/4"
        },
        extraLinks: [
          { label: "Ch. 3.5: Understanding Learning Curves", url: "https://huggingface.co/learn/llm-course/chapter3/5" },
          { label: "Ch. 3.7: End-of-Chapter Quiz", url: "https://huggingface.co/learn/llm-course/chapter3/7" }
        ]
      },
      {
        id: "m4-s4",
        code: "4.4",
        title: "Made With ML — Experiment Tracking & Slice Evaluation",
        platform: "Made With ML",
        platformKey: "mwml",
        type: "study",
        duration: "45 min",
        cert: null,
        intro: "Learn production ML discipline from Goku Mohandas: never lose track of which hyperparameters produced your best checkpoint, and never trust a single global accuracy number without per-class & slice evaluation.",
        focusPoints: [
          "See how MLflow logs parameters, metrics per epoch, artifacts, and model checkpoints cleanly.",
          "Learn why Macro-F1, confusion matrices, and slice evaluation expose silent failures hidden by overall accuracy."
        ],
        primaryLink: {
          label: "Read Made With ML: Experiment Tracking (MLflow)",
          url: "https://madewithml.com/courses/mlops/experiment-tracking/"
        },
        extraLinks: [
          { label: "Read Made With ML: Evaluation", url: "https://madewithml.com/courses/mlops/evaluation/" }
        ]
      },
      {
        id: "m4-s5",
        code: "4.5",
        title: "Build Lab 04: PyTorch Classifier + MLflow Experiment Lab",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "3–5 days (bite-sized)",
        cert: null,
        intro: "Train a PyTorch multi-class text classifier with a hand-written training loop and run 4 disciplined MLflow experiments: single-batch overfit sanity check, intentional underfit, intentional overfit, and regularized best run.",
        focusPoints: [
          "Fit vocab/stats ONLY on train (zero data leakage) and touch test exactly once at the very end.",
          "Run mlflow ui locally to compare your 4 loss curves side-by-side.",
          "Inspect your top 10 highest-confidence mistakes in error_analysis.py."
        ],
        primaryLink: {
          label: "Open Lab 04 Spec on GitHub",
          url: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/04-pytorch-mlflow/README.md"
        },
        extraLinks: [],
        buildSpec: {
          folder: "labs/04-pytorch-mlflow",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/04-pytorch-mlflow/README.md",
          goal: "Write a manual PyTorch training/validation loop, track 4 controlled experiments in MLflow (sanity overfit, underfit, overfit, regularized), and perform error analysis.",
          deliverables: [
            "data.py — Stratified train/val/test splits (zero leakage) + PyTorch Dataset & dynamic-padding DataLoader",
            "model.py — Clean nn.Module text classifier",
            "train.py — Manual PyTorch loop (zero_grad, backward, clip_grad_norm_, step, early stopping) + MLflow logging",
            "error_analysis.py — Prints/saves top 10 highest-confidence validation mistakes",
            "EXPERIMENT_LOG.md + tests/test_data_and_model.py + notes.md"
          ],
          constraints: [
            "Write the core PyTorch loop yourself (no Trainer or Lightning in train.py).",
            "Touch the test split strictly ONCE after selecting your best regularized model on val.",
            "Keep mlruns/ and *.pt checkpoints gitignored."
          ],
          checklist: [
            "pytest verifies shapes, zero train/val/test leakage, and weight update on 1 step",
            "All 4 named runs logged cleanly in MLflow and recorded in EXPERIMENT_LOG.md",
            "Single-batch sanity run reaches loss < 0.05",
            "error_analysis.py surfaces real mistakes analyzed in notes.md"
          ],
          defenseQuestions: [
            "Why is overfitting a single batch to zero loss the first sanity check ML engineers run?",
            "What exact bugs happen if you forget optimizer.zero_grad(), model.eval(), or torch.no_grad()?",
            "How do train vs. val loss curves distinguish underfitting from overfitting, and what levers fix each?",
            "Why is Macro-F1 often more honest than raw accuracy?"
          ]
        }
      }
    ]
  },

  // =========================================================================
  // MODULE 5: Tokenizers & Build GPT From Scratch (Karpathy)
  // =========================================================================
  {
    id: "mod-5",
    number: 5,
    phase: "Phase 3 · Deep Learning Internals",
    title: "Tokenizers & Build GPT From Scratch",
    subtitle: "Follow Andrej Karpathy step-by-step to code Byte-Pair Encoding and a working causal GPT Transformer in PyTorch.",
    labFolder: "labs/05-mini-gpt",
    outcome: "Zero remaining black-box mystery in Transformers — you have built BPE tokenization and multi-head causal self-attention with your own hands.",
    gateQuestions: [
      {
        q: "Why do we divide Q @ K.T by sqrt(d_k) before softmax?",
        a: "Without dividing by sqrt(d_k), dot products grow in variance proportional to d_k, pushing softmax into extreme one-hot saturation where gradients vanish."
      },
      {
        q: "Why must the causal mask set future positions to -infinity BEFORE softmax rather than multiplying by 0 after?",
        a: "Setting -inf before softmax makes exp(-inf) = 0 so the remaining past weights still sum to exactly 1.0 as a valid probability distribution."
      },
      {
        q: "Why do frontier LLMs sometimes struggle to count letters in 'strawberry' or reverse strings?",
        a: "Because BPE tokenizers pack multi-character chunks into single integer token IDs — the Transformer operates on subword chunks, not individual characters."
      }
    ],
    steps: [
      {
        id: "m5-s1",
        code: "5.1",
        title: "Karpathy Lectures 2 & 3: Language Modeling & MLP (makemore)",
        platform: "Karpathy Zero to Hero",
        platformKey: "karpathy",
        type: "study",
        duration: "3 hrs",
        cert: null,
        intro: "Build rock-solid fluency with PyTorch tensors, broadcasting rules, lookup embedding tables, and autoregressive negative log-likelihood loss before scaling up to the full GPT architecture.",
        focusPoints: [
          "Watch Lecture 2 (Bigrams + torch.Tensor broadcasting) and Lecture 3 (MLP language model + embedding lookup table).",
          "Pause and predict every tensor shape BEFORE Karpathy prints it — that habit builds permanent PyTorch fluency.",
          "Check why initial random cross-entropy loss always starts near ln(vocab_size)."
        ],
        primaryLink: {
          label: "Watch Karpathy Lecture 2: Bigrams & Tensors",
          url: "https://www.youtube.com/watch?v=PaCmpygFfXo"
        },
        extraLinks: [
          { label: "Watch Karpathy Lecture 3: MLP (makemore Part 2)", url: "https://www.youtube.com/watch?v=TCH_1BHY58I" },
          { label: "Zero to Hero GitHub Notebooks", url: "https://github.com/karpathy/nn-zero-to-hero" }
        ]
      },
      {
        id: "m5-s2",
        code: "5.2",
        title: "Byte-Pair Encoding (BPE) Tokenizers — Karpathy + HF Ch. 6",
        platform: "Karpathy + HF LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "2 hrs",
        cert: "hf-llm",
        intro: "Tokenization is the hidden culprit behind half of all weird LLM bugs (trailing spaces, math mistakes, JSON glitches, non-English token bloat). Learn BPE visually with Hugging Face Chapter 6 and code-first with Karpathy's legendary tokenizer lecture.",
        focusPoints: [
          "Read HF LLM Course Ch. 6.5 (BPE) to keep your HF LLM Course coverage complete.",
          "Watch Karpathy Lecture 8 (first 60–90 mins covers the complete core BPE algorithm cleanly).",
          "See how UTF-8 bytes (0..255) guarantee zero 'unknown token' crashes on any text or emoji."
        ],
        primaryLink: {
          label: "Watch Karpathy Lecture 8: Build the GPT Tokenizer",
          url: "https://www.youtube.com/watch?v=zduSFxRajkE"
        },
        extraLinks: [
          { label: "HF LLM Ch. 6.5: Byte-Pair Encoding", url: "https://huggingface.co/learn/llm-course/chapter6/5" },
          { label: "Karpathy minBPE Reference Repo", url: "https://github.com/karpathy/minbpe" }
        ]
      },
      {
        id: "m5-s3",
        code: "5.3",
        title: "Karpathy Lecture 7: Let's Build GPT From Scratch",
        platform: "Karpathy Zero to Hero",
        platformKey: "karpathy",
        type: "study",
        duration: "2 hrs",
        cert: null,
        intro: "The crown jewel of deep learning education. Watch Andrej Karpathy build a complete decoder-only Transformer (GPT) from first principles — every single line of causal self-attention, multi-head projection, residual connections, and LayerNorm explained.",
        focusPoints: [
          "Pay special attention to the 'mathematical trick in self-attention' (lower-triangular matrix multiplication -> causal masked softmax).",
          "Track (B, T, C) -> (B, nh, T, hs) -> attention (B, nh, T, T) -> re-assembled (B, T, C).",
          "Notice how few lines of actual code a GPT Transformer really is once you understand every matrix multiply."
        ],
        primaryLink: {
          label: "Watch Karpathy Lecture 7: Build GPT From Scratch",
          url: "https://www.youtube.com/watch?v=kCc8FmEb1nY"
        },
        extraLinks: []
      },
      {
        id: "m5-s4",
        code: "5.4",
        title: "Build Lab 05: Mini BPE Tokenizer & Causal GPT",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "4–6 days (bite-sized)",
        cert: null,
        intro: "Implement your own byte-level BPE tokenizer and a shape-annotated mini GPT Transformer in PyTorch without nn.MultiheadAttention. Prove with a unit test that mutating future token t+1 causes strictly 0.0 change in logits at positions 0..t.",
        focusPoints: [
          "Write every shape comment (B, T, C, nh, hs) yourself inside CausalSelfAttention.",
          "Include the causality leakage unit test in test_gpt.py — one of the coolest tests you'll ever write.",
          "Save generation snapshots at step 0, midpoint, and final step in samples.txt."
        ],
        primaryLink: {
          label: "Open Lab 05 Spec on GitHub",
          url: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/05-mini-gpt/README.md"
        },
        extraLinks: [],
        buildSpec: {
          folder: "labs/05-mini-gpt",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/05-mini-gpt/README.md",
          goal: "Implement a lossless UTF-8 BPE tokenizer and a modular decoder-only GPT Transformer from scratch in PyTorch with causal self-attention and temperature/top-k sampling.",
          deliverables: [
            "bpe.py — BasicBPETokenizer (train, encode, decode) over UTF-8 bytes with lossless round-trip",
            "gpt.py — Token+Pos embeddings, CausalSelfAttention (Q@K.T/sqrt(hs) + tril -inf mask), Pre-LN Block, generate(temperature, top_k)",
            "train_gpt.py — CPU-friendly training script printing train/val loss progression",
            "samples.txt — Text samples at step 0, midpoint, and final step",
            "tests/test_bpe.py + tests/test_gpt.py (including causality leakage test) + notes.md"
          ],
          constraints: [
            "Do NOT use nn.MultiheadAttention, nn.TransformerDecoderLayer, or transformers.GPT2LMHeadModel.",
            "Causality test must verify mutating input token t+1 changes logits at 0..t by strictly < 1e-6."
          ],
          checklist: [
            "test_bpe.py passes lossless round-trip on unseen strings (punctuation, numbers, emojis) with compression ratio > 1.0",
            "test_gpt.py passes causality leakage test and verifies (B, T, vocab_size) output shape",
            "Initial loss starts near ln(V) and decreases smoothly; samples.txt shows clear learning",
            "notes.md explains every tensor shape transition in CausalSelfAttention"
          ],
          defenseQuestions: [
            "Why do we divide Q @ K.T by sqrt(d_k) before softmax? What breaks if we skip it?",
            "Why apply the -inf causal mask BEFORE softmax instead of zeroing after?",
            "Why do residual connections and LayerNorm make deep Transformers trainable?",
            "How does your BPE lab explain why LLMs fail to count letters in 'strawberry'?"
          ]
        }
      }
    ]
  },

  // =========================================================================
  // MODULE 6: Fine-Tuning (LoRA/QLoRA), Production MLOps & HF LLM Cert!
  // =========================================================================
  {
    id: "mod-6",
    number: 6,
    phase: "Phase 4 · Fine-Tuning & Production MLOps",
    title: "LoRA Fine-Tuning & Production MLOps",
    subtitle: "Complete your Hugging Face LLM Certificate with SFT & LoRA, master Made With ML testing/serving/CI, and ship the capstone benchmark.",
    labFolder: "labs/06-lora-finetune",
    outcome: "Full-stack AI Engineering capability: fine-tuning open models with LoRA, quantitative benchmarking, FastAPI serving, CI/CD — plus your 2nd free Hugging Face Certificate!",
    gateQuestions: [
      {
        q: "For W in R^(4096x4096) and LoRA rank r=8, how many parameters are in BA vs W, and why is B initialized to zero?",
        a: "W has 16,777,216 params; B (4096x8) + A (8x4096) has 65,536 params (~256x reduction). Initializing B=0 makes ΔW=BA=0 at step 0 so training starts cleanly from the exact pretrained model behavior."
      },
      {
        q: "When should you NOT fine-tune an LLM (prefer RAG or prompting instead)?",
        a: "Don't fine-tune for fast-changing factual knowledge or verbatim citations (use RAG). Fine-tune when you need consistent output format, domain style, lower latency on a smaller model, or specialized tool-calling behavior."
      },
      {
        q: "Distinguish invariance, directional, and minimum functionality behavioral tests in ML systems.",
        a: "Minimum functionality tests verify obvious core cases; invariance tests verify outputs stay stable under irrelevant noise (extra spaces/typos); directional tests verify outputs shift in the expected direction when a key signal changes."
      }
    ],
    steps: [
      {
        id: "m6-s1",
        code: "6.1",
        title: "HF LLM Course — Ch. 11: Chat Templates & SFTTrainer",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "50 min",
        cert: "hf-llm",
        intro: "Enter the modern LLM fine-tuning chapter of the Hugging Face LLM Course! Learn how chat templates structure instruction-tuning data and how TRL's SFTTrainer runs Supervised Fine-Tuning cleanly.",
        focusPoints: [
          "Understand why mismatched chat templates between training and inference silently ruin fine-tuned models.",
          "Review dataset formatting and SFTTrainer configuration in Sections 11.1–11.3."
        ],
        primaryLink: {
          label: "Open HF LLM Ch. 11.1: Fine-Tune LLMs",
          url: "https://huggingface.co/learn/llm-course/chapter11/1"
        },
        extraLinks: [
          { label: "Ch. 11.2: Chat Templates", url: "https://huggingface.co/learn/llm-course/chapter11/2" },
          { label: "Ch. 11.3: Fine-Tuning with SFTTrainer", url: "https://huggingface.co/learn/llm-course/chapter11/3" }
        ]
      },
      {
        id: "m6-s2",
        code: "6.2",
        title: "HF LLM Course — Ch. 11.4 & 11.5: LoRA / QLoRA & Evaluation",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "60 min",
        cert: "hf-llm",
        intro: "Connect your linear algebra directly to modern GPU engineering: freeze W, learn low-rank ΔW = BA with PEFT, combine with 4-bit quantization (QLoRA) so 1B–7B models train on free Google Colab T4 GPUs, and evaluate honestly.",
        focusPoints: [
          "Understand every LoraConfig knob: rank r, lora_alpha scaling (alpha/r), lora_dropout, and target_modules.",
          "Compare LoRA vs QLoRA (4-bit NF4 base weights + bf16/fp16 adapter updates).",
          "Optionally pair with DeepLearning.AI's Finetuning Large Language Models short course."
        ],
        primaryLink: {
          label: "Open HF LLM Ch. 11.4: LoRA (Low-Rank Adaptation)",
          url: "https://huggingface.co/learn/llm-course/chapter11/4"
        },
        extraLinks: [
          { label: "Ch. 11.5: Evaluation", url: "https://huggingface.co/learn/llm-course/chapter11/5" },
          { label: "Companion: Finetuning LLMs (DeepLearning.AI)", url: "https://www.deeplearning.ai/courses/finetuning-large-language-models" }
        ]
      },
      {
        id: "m6-s3",
        code: "6.3",
        title: "HF LLM Course — Ch. 11 Exam & Earn LLM Course Certificate!",
        platform: "Hugging Face LLM",
        platformKey: "hf-llm",
        type: "study",
        duration: "25 min",
        cert: "hf-llm",
        intro: "Finish the Chapter 11 certification exam to earn your 2nd free Hugging Face Certificate! You've also unlocked optional Chapter 12 (Reasoning Models & GRPO like DeepSeek-R1) whenever you want to explore RL for LLMs.",
        focusPoints: [
          "Double-check you're logged into your Hugging Face account before taking the exam.",
          "Celebrate locking in BOTH free Hugging Face Certificates (AI Agents + LLM Course)!"
        ],
        primaryLink: {
          label: "Take HF LLM Ch. 11 Final Exam",
          url: "https://huggingface.co/learn/llm-course/chapter11/7"
        },
        extraLinks: [
          { label: "Bonus Frontier: Ch. 12 Build Reasoning Models (GRPO)", url: "https://huggingface.co/learn/llm-course/chapter12/1" }
        ]
      },
      {
        id: "m6-s4",
        code: "6.4",
        title: "Made With ML — Testing ML Systems & Serving APIs",
        platform: "Made With ML",
        platformKey: "mwml",
        type: "study",
        duration: "50 min",
        cert: null,
        intro: "Bridge models into rock-solid production software. Learn the 3 pillars of ML testing (code, data, behavioral models) and clean FastAPI model serving practices.",
        focusPoints: [
          "Master Minimum Functionality, Invariance, and Directional behavioral tests.",
          "Learn how data validation tests catch silent schema/label corruption before training starts.",
          "Review production FastAPI serving patterns (lifespan startup loading, strict contracts, health checks)."
        ],
        primaryLink: {
          label: "Read Made With ML: Testing ML Systems",
          url: "https://madewithml.com/courses/mlops/testing/"
        },
        extraLinks: [
          { label: "Read Made With ML: Serving", url: "https://madewithml.com/courses/mlops/serving/" }
        ]
      },
      {
        id: "m6-s5",
        code: "6.5",
        title: "Made With ML — CI/CD Workflows & Production Monitoring",
        platform: "Made With ML",
        platformKey: "mwml",
        type: "study",
        duration: "45 min",
        cert: null,
        intro: "Learn how production AI teams automate testing, linting, and evaluation gates in GitHub Actions — and monitor data drift, latency spikes, and quality regressions after deployment.",
        focusPoints: [
          "Understand what belongs in fast CPU CI (code/data/contract/mock behavioral tests) vs. scheduled GPU eval workflows.",
          "Learn the key production signals to monitor: latency p95, schema failure rate, refusal rate, and input drift."
        ],
        primaryLink: {
          label: "Read Made With ML: CI/CD",
          url: "https://madewithml.com/courses/mlops/cicd/"
        },
        extraLinks: [
          { label: "Read Made With ML: Monitoring", url: "https://madewithml.com/courses/mlops/monitoring/" }
        ]
      },
      {
        id: "m6-s6",
        code: "6.6",
        title: "Build Lab 06: LoRA Fine-Tune + Benchmark + Production CI",
        platform: "Hands-On Build",
        platformKey: "lab",
        type: "build",
        duration: "4–6 days (bite-sized)",
        cert: null,
        intro: "Your capstone build! Fine-tune a small open LLM (1B–3B) on free Google Colab T4 using LoRA/QLoRA for a strict structured-output task, benchmark base prompting vs. LoRA head-to-head on held-out examples, and ship FastAPI serving + behavioral tests + CI.",
        focusPoints: [
          "Always benchmark the prompted base model FIRST so your LoRA delta is scientifically honest.",
          "Verify <2% trainable parameters and confirm your manual ΔW = BA math matches PEFT's printout.",
          "Never commit binary model weights — push your lightweight LoRA adapter + Model Card to Hugging Face Hub!"
        ],
        primaryLink: {
          label: "Open Lab 06 Spec on GitHub",
          url: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/06-lora-finetune/README.md"
        },
        extraLinks: [
          { label: "HF LLM Ch. 4: Sharing Models & Model Cards", url: "https://huggingface.co/learn/llm-course/chapter4/1" }
        ],
        buildSpec: {
          folder: "labs/06-lora-finetune",
          readmeUrl: "https://github.com/maadan-dev/ai-engineering-lab/blob/main/labs/06-lora-finetune/README.md",
          goal: "Fine-tune a 1B–3B open LLM with LoRA/QLoRA on free Colab T4 for a strict JSON structured-output task, prove whether LoRA beats base prompting, and wrap serving + behavioral/data tests in CI.",
          deliverables: [
            "dataset/train.jsonl & dataset/eval.jsonl (300-1000 clean examples, zero train/eval leakage)",
            "schemas.py — Strict Pydantic output contract",
            "train_lora.ipynb — Reproducible Colab T4 QLoRA/SFTTrainer notebook (<2% trainable params)",
            "eval_benchmark.py & BENCHMARK.md — Base zero-shot vs few-shot vs LoRA (valid JSON %, F1/accuracy, latency)",
            "api.py — FastAPI inference wrapper (with stub mode for CPU CI) + tests/ (data, contract, behavioral) + notes.md"
          ],
          constraints: [
            "Never commit model weights (*.safetensors, *.bin) to Git.",
            "Measure prompted base model BEFORE training — never claim improvement without a controlled baseline.",
            "Document your hand-calculated LoRA parameter count vs. PEFT printout in notes.md."
          ],
          checklist: [
            "Automated data test confirms zero train/eval duplicate leakage",
            "LoRA adapter trains cleanly on free Colab T4 with <2% trainable params",
            "BENCHMARK.md reports honest Base vs. LoRA metrics on identical eval.jsonl",
            "pytest passes data, contract, and behavioral tests cleanly in offline CI"
          ],
          defenseQuestions: [
            "With W in R^(4096x4096) and r=8, compute LoRA's exact parameter reduction and explain why B is initialized to 0.",
            "What is the difference between LoRA and QLoRA, and what trade-off does 4-bit NF4 introduce?",
            "When should you NOT fine-tune (use RAG/prompting instead), and when does fine-tuning truly pay off?",
            "Explain invariance, directional, and minimum functionality tests in ML systems."
          ]
        }
      }
    ]
  }
];
