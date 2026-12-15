# Lab 01: Math for AI — Learning Notes

**Date Started:** 2026-12-12
**Date Completed:** 2026-12-15

## 1. Key Concepts That Clicked
- Softmax outputs sum to 1 because the numerator terms add up to exactly the denominator. I use that as a quick self-check.
- Subtracting the max logit doesn't change softmax. Every term picks up the same factor, exp(-m), and it cancels between top and bottom. Adding a constant is invisible to softmax. Multiplying changes the gaps, so it isn't (temperature < 1 sharpens, > 1 flattens).
- `keepdims=True` on the max and the sum so each row gets its own value when broadcasting.
- Cross-entropy is -ln(p of the correct class). Big when the probability on the right answer is small. Don't compute log(softmax(x)) directly because the probability underflows to 0 and log gives inf. Use (x - m) - log(sum(exp(x - m))).
- `grad` is just the derivative of the loss with respect to that node. Each operation only knows its own small derivative, and the chain rule (local derivative × out.grad) passes the gradient back one step at a time.
- Local derivatives: add copies the gradient to both parents. Multiply gives each parent the other one's value × out.grad. Power is n·x^(n-1). tanh is 1 - t².
- `+=` in every `_backward` because a variable used in several places gets a share from each path. `x * x + x` at x = 3 gives 7.
- Neg, sub and div need no new calculus. They're built from add, mul and pow. The reflected methods (`__radd__`, `__rmul__`, ...) exist because Python falls back to them when the left side is a plain number.
- Training loop: forward pass, reset every grad to 0, backward, then `p.data -= lr * p.grad`. Reset because `backward()` accumulates.
- A 2→4→1 network has 17 parameters (8 + 4 weights, 4 + 1 biases).
- Result: the MLP learned XOR. Loss went from about 4.8 to 0.25 by epoch 90, and all four predictions landed within about 0.09 of their targets. Autograd matched the finite-difference gradient on `x * x + x` (7.0).

## 2. Bugs I Hit & How I Debugged Them
- **Bug:** Part A (cosine similarity) had no bugs. I wrote it straight from what I already knew.
  - **Root Cause:** n/a. The only gap was numpy syntax (norms, `axis`).
  - **Fix:** n/a
- **Bug:** Hand-computed softmax([1000, 999]) gave [0.731, 0.503].
  - **Root Cause:** Division slip. 0.368 / 1.368 is 0.269.
  - **Fix:** The outputs added up to 1.234, not 1. If it doesn't sum to 1, something is wrong.
- **Bug:** Thought a row multiplied by 10 gives the same softmax as the original.
  - **Root Cause:** Mixed up shifting and scaling. Only adding a constant cancels.
  - **Fix:** Add = no change. Multiply by more than 1 = sharper. Less than 1 = flatter.
- **Bug:** Gave -0.69 as the loss for logits [2, 2].
  - **Root Cause:** That's the log-softmax. I forgot the final sign flip.
  - **Fix:** A loss is never negative. If it is, I missed the minus.
- **Bug:** `losses.py` rejects 1D logits (`if logits.ndim != 2`), but the spec allows (V,) with an int target.
  - **Root Cause:** I only handled the batched case.
  - **Fix:** Promoted 1D inputs via `logits[np.newaxis, :]` to turn `(V,)` into `(1, V)`.
- **Bug:** `losses.py` doesn't validate targets. A target of -1 wraps around silently, and a target >= V raises IndexError instead of ValueError.
  - **Root Cause:** I never checked the range.
  - **Fix:** Checked `np.any(targets < 0) or np.any(targets >= logits.shape[1])` and raised `ValueError`.
- **Bug:** `losses.py` returns `np.float64`, and I left a stray `print(np.asarray(1))` in the file.
  - **Root Cause:** Forgot `float(...)` and my scratch test.
  - **Fix:** Wrapped return in `float(...)` and deleted the print.
- **Bug:** `activations.py` check `temperature <= 0` lets NaN through.
  - **Root Cause:** Any comparison with NaN is False.
  - **Fix:** Changed guard to `if not (temperature > 0):`.
- **Bug:** `__rmul__` crashed with a TypeError.
  - **Root Cause:** I wrote `self.__mul__(self, other)`, which passes `self` twice.
  - **Fix:** `self.__mul__(other)`. Python already passes `self`.
- **Bug:** `__sub__` passed a method into `__add__`.
  - **Root Cause:** `other.__neg__` without `()` is the method object, not its result.
  - **Fix:** `self + (-other)`.
- **Bug:** Worked out the gradient of `x ** 3` at x = 2 as 6 instead of 24.
  - **Root Cause:** Had 6x² right but forgot to plug in x = 2 at the last step.
  - **Fix:** Plug in the value, then multiply by `out.grad`.
- **Bug:** Gave 0.875 for the tanh gradient when out = 0.5 and out.grad = 2.
  - **Root Cause:** Per review, I used the wrong power and skipped the multiply by `out.grad`. The answer is (1 - 0.5²) × 2 = 1.5.
  - **Fix:** 1 - t², then × out.grad.
- **Bug:** First draft of `Neuron` used plain floats for the weights and `math.tanh` in `__call__`.
  - **Root Cause:** The numbers never became `Value`s, so no graph was built and backward couldn't reach the parameters. `parameters()` also added the bias into each weight.
  - **Fix:** Wrap weights and bias in `Value(...)`, call `.tanh()` on the `Value`, return weights and bias as separate items.
- **Bug:** `Layer.parameters()` returned `None`.
  - **Root Cause:** `list.extend` returns `None`, and I returned its result.
  - **Fix:** Loop with `extend`, then `return result` after the loop.
- **Bug:** Counted 20 parameters for the 2→4→1 network instead of 17.
  - **Root Cause:** Gave the output neuron 4 biases. Every neuron has one.
  - **Fix:** Count neurons: 5 neurons means 5 biases.

## 3. My 2-Minute Plain-English Explanation (Without Looking at Code)
> In Lab 01, I built the core mathematical pieces behind retrieval and neural networks from scratch without PyTorch. First, vectorized cosine similarity computes `(N, D) @ (D,) -> (N,)` divided by row/query norms while safely returning `0.0` for zero vectors. Second, numerically stable softmax divides by temperature and subtracts `max(logits)` before `exp()` so large numbers like `1000` don't overflow — subtracting a constant cancels out mathematically while temperature scaling stretches or flattens gaps. Third, cross-entropy uses log-sum-exp `(z - m) - log(sum(exp(z - m)))` so confidently wrong predictions stay finite instead of underflowing `softmax` to `0.0` and hitting `-log(0) = inf`. Finally, I built a scalar autograd engine (`Value`) that tracks a computation graph and runs reverse-mode chain rule (`+=` so reused variables sum all paths, and zeroing `.grad` every epoch so old gradients don't carry over), then trained a 2→4→1 `tanh` MLP to learn XOR — where `tanh` is essential because stacking purely linear layers collapses into one linear equation (`A*x1 + B*x2 + C`) that mathematically cannot fit XOR (`+3 ≠ -1`).

## 4. Self-Check Gate
- [ ] Wrote first draft myself (no blind copy-paste). Part A & B yes. Part C and Part D were built step by step with AI guidance, and `backward()` (topological sort) came from AI — will rebuild `backward()` solo later.
- [x] All tests pass cleanly (20/20 pytest + XOR MLP converges 4.4854 -> 0.0443)
- [x] Answered every Verbal Defense question in README.md cold & locked in gaps