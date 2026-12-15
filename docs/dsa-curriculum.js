// Verified 68-Problem Daily DSA Gym (10 Interview Patterns + Tree/Graph Fear-Buster Ramp + Spaced Repetition)
// Every LeetCode slug, problem number, title, and difficulty verified via LeetCode GraphQL (0 paid-only problems).
// Zero solution code — only pattern rationale, complexity targets, mental models, and optional 1-line invariant hints.

window.AI_LAB_DSA = [
  {
    id: "pat-1",
    number: 1,
    title: "Arrays & Hashing",
    subtitle: "Turn O(n^2) nested loops into O(n) lookups with hash maps, sets, and prefix products.",
    mentalModel: "Whenever you find yourself scanning backward for a match or counting repeats inside a nested loop, trade O(n) memory for an O(1) dict/set lookup.",
    problems: [
      {
        id: "lc-217",
        num: 217,
        title: "Contains Duplicate",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/contains-duplicate/",
        why: "Warmup for trading O(n) space for O(1) membership checks with a set.",
        hint: "Track seen values in a hash set; return True the moment an element is already in seen.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-242",
        num: 242,
        title: "Valid Anagram",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/valid-anagram/",
        why: "Frequency counting is the foundation of dozens of string and window problems.",
        hint: "Compare character frequency maps (or a 26-slot count array) after checking equal lengths.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-1",
        num: 1,
        title: "Two Sum",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/two-sum/",
        why: "The canonical complement-lookup hash map pattern.",
        hint: "As you scan x at index i, check if (target - x) is already in your value->index map before inserting x.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-49",
        num: 49,
        title: "Group Anagrams",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/group-anagrams/",
        why: "Teaches designing canonical immutable hash keys (tuple of 26 counts vs. sorted string).",
        hint: "Map each word to a tuple of 26 letter counts and group words sharing the same key in a dict.",
        complexity: "Time O(n * k) · Space O(n * k)"
      },
      {
        id: "lc-347",
        num: 347,
        title: "Top K Frequent Elements",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/top-k-frequent-elements/",
        why: "Introduces bucket sort by frequency to beat O(n log n) sorting.",
        hint: "Count frequencies, then place each number into buckets[freq] (size n+1) and walk buckets backwards.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-238",
        num: 238,
        title: "Product of Array Except Self",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/product-of-array-except-self/",
        why: "Classic prefix-then-suffix two-pass trick without using division.",
        hint: "Pass 1 left-to-right stores running prefix product in ans[i]; Pass 2 right-to-left multiplies by running suffix product.",
        complexity: "Time O(n) · Space O(1) extra"
      },
      {
        id: "lc-36",
        num: 36,
        title: "Valid Sudoku",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/valid-sudoku/",
        why: "Clean hash-set coordinate indexing: map any cell (r, c) to its 3x3 box (r // 3, c // 3).",
        hint: "Keep sets for rows[r], cols[c], and boxes[(r // 3, c // 3)]; return False on any duplicate non-'.' digit.",
        complexity: "Time O(1) · Space O(1)"
      },
      {
        id: "lc-128",
        num: 128,
        title: "Longest Consecutive Sequence",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/longest-consecutive-sequence/",
        why: "Classic O(n) set-starting-point trick — never start counting from the middle of a streak.",
        hint: "Put all numbers in a set; only expand x, x+1, x+2... when (x - 1) is NOT in the set.",
        complexity: "Time O(n) · Space O(n)"
      }
    ]
  },
  {
    id: "pat-2",
    number: 2,
    title: "Two Pointers",
    subtitle: "Eliminate extra memory and quadratic scans using opposite-end or read/write indices.",
    mentalModel: "Two pointers shine when the array is sorted (inward l/r elimination) or when you compact/merge arrays in-place (read/write pointers).",
    problems: [
      {
        id: "lc-125",
        num: 125,
        title: "Valid Palindrome",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/valid-palindrome/",
        why: "Clean practice for inward-moving left/right pointers with character skipping.",
        hint: "Advance l and r past non-alphanumeric chars, compare lowercased chars, and stop when l >= r.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-283",
        num: 283,
        title: "Move Zeroes",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/move-zeroes/",
        why: "Core in-place read/write pointer invariant used across array compaction problems.",
        hint: "Keep a write pointer for the next non-zero slot; whenever read sees non-zero, swap with write and advance both.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-88",
        num: 88,
        title: "Merge Sorted Array",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/merge-sorted-array/",
        why: "Teaches writing from the BACK of an array so you never overwrite unmerged values.",
        hint: "Start three pointers at m-1, n-1, and m+n-1; place the larger value at the end and step backward.",
        complexity: "Time O(m + n) · Space O(1)"
      },
      {
        id: "lc-167",
        num: 167,
        title: "Two Sum II - Input Array Is Sorted",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
        why: "Shows how sorted order lets you discard half the search space one pointer step at a time.",
        hint: "Start l=0, r=n-1. If sum < target move l right; if sum > target move r left.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-15",
        num: 15,
        title: "3Sum",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/3sum/",
        why: "Combines sorting, Two Sum II, and careful duplicate skipping — top real-interview staple.",
        hint: "Sort first. Fix i (skipping duplicate nums[i]), then run Two Sum II on (i+1 .. n-1) while skipping duplicate l/r values.",
        complexity: "Time O(n^2) · Space O(1)"
      },
      {
        id: "lc-11",
        num: 11,
        title: "Container With Most Water",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/container-with-most-water/",
        why: "Proves a greedy invariant with opposite-end pointers.",
        hint: "Width always shrinks by 1, so only moving the SHORTER wall inward can possibly increase area.",
        complexity: "Time O(n) · Space O(1)"
      }
    ]
  },
  {
    id: "pat-3",
    number: 3,
    title: "Sliding Window",
    subtitle: "Maintain a dynamic contiguous subarray/substring invariant in O(n) amortized time.",
    mentalModel: "Every sliding window problem has just two lines of logic: expand r to include a new element, then shrink l while the window violates (or satisfies) your invariant.",
    problems: [
      {
        id: "lc-121",
        num: 121,
        title: "Best Time to Buy and Sell Stock",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
        why: "Minimal running-state window: track the lowest buy price seen so far.",
        hint: "Scan once keeping min_price so far and max(best, price - min_price).",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-643",
        num: 643,
        title: "Maximum Average Subarray I",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/maximum-average-subarray-i/",
        why: "Purest fixed-size k sliding window warmup: add entering element, subtract leaving element.",
        hint: "Compute initial sum of nums[:k]; for r in range(k, n), update cur += nums[r] - nums[r - k] and track max.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-3",
        num: 3,
        title: "Longest Substring Without Repeating Characters",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
        why: "The #1 variable-size sliding window template every engineer should code cold.",
        hint: "Expand r; while s[r] is in your window set (or last_seen[ch] >= l), shrink l from the left.",
        complexity: "Time O(n) · Space O(min(n, alphabet))"
      },
      {
        id: "lc-209",
        num: 209,
        title: "Minimum Size Subarray Sum",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/minimum-size-subarray-sum/",
        why: "Builds muscle memory for shrink-while-valid minimum window problems.",
        hint: "Add nums[r] to window_sum; while window_sum >= target, update min_len and subtract nums[l], l += 1.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-424",
        num: 424,
        title: "Longest Repeating Character Replacement",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/longest-repeating-character-replacement/",
        why: "Teaches tracking max frequency inside a window to test validity in O(1).",
        hint: "Window [l..r] is valid when (window_len - max_freq) <= k; otherwise decrement count[s[l]] and l += 1.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-567",
        num: 567,
        title: "Permutation in String",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/permutation-in-string/",
        why: "Fixed-size sliding window over frequency counts.",
        hint: "Slide a fixed window of length len(s1) across s2, updating entering/leaving character counts in O(1).",
        complexity: "Time O(n) · Space O(1)"
      }
    ]
  },
  {
    id: "pat-4",
    number: 4,
    title: "Stack & Monotonic Stack",
    subtitle: "Match nested structure and find 'next greater/smaller' elements in a single linear pass.",
    mentalModel: "A stack remembers 'unresolved past items waiting for their future match'. Each element is pushed once and popped at most once -> guaranteed O(n).",
    problems: [
      {
        id: "lc-20",
        num: 20,
        title: "Valid Parentheses",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/valid-parentheses/",
        why: "Core LIFO matching pattern for parsers, compilers, and JSON/bracket checks.",
        hint: "Push opening brackets; on a closing bracket, confirm stack is non-empty and top matches its pair; stack must be empty at end.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-155",
        num: 155,
        title: "Min Stack",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/min-stack/",
        why: "Teaches augmenting a data structure with synchronized metadata for O(1) queries.",
        hint: "Store (val, current_min) tuples (or a parallel min_stack) so pop() restores the previous minimum in O(1).",
        complexity: "Time O(1) ops · Space O(n)"
      },
      {
        id: "lc-150",
        num: 150,
        title: "Evaluate Reverse Polish Notation",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/evaluate-reverse-polish-notation/",
        why: "Directly mirrors expression trees and AST evaluation (like Lab 02's safe calculator!).",
        hint: "Push numbers; on an operator, pop b then a (order matters for - and /!), and note int(a / b) truncates toward zero in Python.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-739",
        num: 739,
        title: "Daily Temperatures",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/daily-temperatures/",
        why: "The canonical Monotonic Decreasing Stack pattern — unlocks an entire class of Mediums.",
        hint: "Store unresolved day indices on a decreasing-temp stack; when today is warmer than stack[-1], pop idx and set ans[idx] = i - idx.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-853",
        num: 853,
        title: "Car Fleet",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/car-fleet/",
        why: "Combines sorting by position with stack-based fleet merging.",
        hint: "Sort cars closest-to-target first; compute arrival time (target - pos) / speed. A car merges into the fleet ahead if its time <= fleet time.",
        complexity: "Time O(n log n) · Space O(n)"
      }
    ]
  },
  {
    id: "pat-5",
    number: 5,
    title: "Binary Search",
    subtitle: "Halve sorted arrays AND monotonic answer spaces in O(log n) without off-by-one bugs.",
    mentalModel: "Binary search isn't just for sorted arrays — it works on ANY problem where feasible(x) flips cleanly from False...False to True...True.",
    problems: [
      {
        id: "lc-704",
        num: 704,
        title: "Binary Search",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/binary-search/",
        why: "Burn the exact loop invariant (l <= r, mid = l + (r - l) // 2) into muscle memory.",
        hint: "Maintain closed interval [l, r]; shrink l = mid + 1 or r = mid - 1 so the loop always terminates.",
        complexity: "Time O(log n) · Space O(1)"
      },
      {
        id: "lc-74",
        num: 74,
        title: "Search a 2D Matrix",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/search-a-2d-matrix/",
        why: "Maps a 2D coordinate grid cleanly to a flat 1D index (row = mid // cols, col = mid % cols).",
        hint: "Treat the m x n matrix as a single sorted array of length m*n using divmod(mid, n).",
        complexity: "Time O(log(m * n)) · Space O(1)"
      },
      {
        id: "lc-875",
        num: 875,
        title: "Koko Eating Bananas",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/koko-eating-bananas/",
        why: "Master 'Binary Search on the Answer Space' — one of the highest-leverage interview tricks.",
        hint: "Search speed k in [1, max(piles)]; write feasible(k) using ceil(pile / k) and find the smallest k where total hours <= h.",
        complexity: "Time O(n log max(piles)) · Space O(1)"
      },
      {
        id: "lc-153",
        num: 153,
        title: "Find Minimum in Rotated Sorted Array",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/",
        why: "Cleaner stepping stone to rotated arrays: compare nums[mid] against nums[r].",
        hint: "If nums[mid] > nums[r], the pivot minimum MUST be strictly to the right (l = mid + 1); else set r = mid.",
        complexity: "Time O(log n) · Space O(1)"
      },
      {
        id: "lc-33",
        num: 33,
        title: "Search in Rotated Sorted Array",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/search-in-rotated-sorted-array/",
        why: "Tests clear case analysis: at any mid, at least one half is guaranteed sorted.",
        hint: "Check if left half [l..mid] is sorted (nums[l] <= nums[mid]); decide whether target lies inside that sorted range, else search the other half.",
        complexity: "Time O(log n) · Space O(1)"
      }
    ]
  },
  {
    id: "pat-6",
    number: 6,
    title: "Linked Lists",
    subtitle: "Master pointer rewiring, dummy heads, Floyd's fast/slow pointers, and LRU caching.",
    mentalModel: "Draw 3 boxes with arrows on paper before coding. Use a dummy head whenever the first node might change, and save `nxt = curr.next` before flipping any pointer.",
    problems: [
      {
        id: "lc-206",
        num: 206,
        title: "Reverse Linked List",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/reverse-linked-list/",
        why: "Building block reused inside half of all Medium linked-list problems.",
        hint: "Keep prev=None, curr=head; save nxt=curr.next, flip curr.next=prev, advance prev=curr, curr=nxt.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-21",
        num: 21,
        title: "Merge Two Sorted Lists",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/merge-two-sorted-lists/",
        why: "Introduces the Dummy Head pattern so you never fight edge cases on the first node.",
        hint: "Create dummy = ListNode(); attach the smaller of l1/l2 to tail.next, then attach whichever list remains.",
        complexity: "Time O(n + m) · Space O(1)"
      },
      {
        id: "lc-876",
        num: 876,
        title: "Middle of the Linked List",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/middle-of-the-linked-list/",
        why: "Gentlest fast/slow pointer warmup: when fast hits the end, slow sits right at the midpoint.",
        hint: "Move slow by 1 and fast by 2 while fast and fast.next exist; return slow.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-141",
        num: 141,
        title: "Linked List Cycle",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/linked-list-cycle/",
        why: "Floyd's tortoise & hare (fast/slow pointers) in O(1) extra space.",
        hint: "Move slow by 1 and fast by 2 while fast and fast.next exist; if slow is fast, a cycle exists.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-19",
        num: 19,
        title: "Remove Nth Node From End of List",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/remove-nth-node-from-end-of-list/",
        why: "Two-pointer fixed-gap trick + dummy head for deleting the head cleanly.",
        hint: "Start slow and fast at dummy; advance fast n+1 steps, then move both until fast is None so slow lands right BEFORE the target.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-143",
        num: 143,
        title: "Reorder List",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/reorder-list/",
        why: "Combines 3 patterns at once: find middle (fast/slow) + reverse second half + interleave.",
        hint: "Split at middle using fast/slow, reverse the second half in-place, then weave nodes alternately from both halves.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-146",
        num: 146,
        title: "LRU Cache",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/lru-cache/",
        why: "One of the most frequently asked practical system-design-meets-DSA questions (Hash Map + Doubly Linked List).",
        hint: "Combine dict[key -> Node] for O(1) lookup with a doubly linked list (dummy head & tail) for O(1) remove and move-to-most-recent.",
        complexity: "Time O(1) ops · Space O(capacity)"
      }
    ]
  },
  {
    id: "pat-7",
    number: 7,
    title: "Trees — Fear-Buster Easy → Medium Ramp",
    subtitle: "8 gentle Easy stepping stones before touching a single Medium — cure recursion fear for good.",
    mentalModel: "A Tree is just a Linked List with TWO `.next` pointers (`node.left` and `node.right`). Don't try to trace the whole tree in your head! Write 1 base case (`if not node: return ...`), assume `dfs(node.left)` and `dfs(node.right)` ALREADY work, and combine their two answers at `node`.",
    problems: [
      {
        id: "lc-94",
        num: 94,
        title: "Binary Tree Inorder Traversal",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/binary-tree-inorder-traversal/",
        why: "Fear-Buster #1: Learn the 4-line recursive DFS skeleton (left -> visit -> right) before anything else.",
        hint: "Helper dfs(node): if not node return; dfs(node.left); res.append(node.val); dfs(node.right).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-104",
        num: 104,
        title: "Maximum Depth of Binary Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/maximum-depth-of-binary-tree/",
        why: "Fear-Buster #2: Return a single number upward from left and right subtrees.",
        hint: "Base case: None -> 0. Otherwise 1 + max(depth(node.left), depth(node.right)).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-226",
        num: 226,
        title: "Invert Binary Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/invert-binary-tree/",
        why: "Fear-Buster #3: Do 1 tiny local swap at the current node and trust recursion to mirror both subtrees.",
        hint: "If root is None return None; swap root.left and root.right, recursively invert both, and return root.",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-100",
        num: 100,
        title: "Same Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/same-tree/",
        why: "Fear-Buster #4: Walk two trees in lockstep with 3 crisp base cases.",
        hint: "Both None -> True; one None or values differ -> False; recurse on (p.left, q.left) and (p.right, q.right).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-101",
        num: 101,
        title: "Symmetric Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/symmetric-tree/",
        why: "Fear-Buster #5: Literally Same Tree with one twist — compare left.left with right.right and left.right with right.left!",
        hint: "Write is_mirror(a, b): check a.val == b.val and is_mirror(a.left, b.right) and is_mirror(a.right, b.left).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-112",
        num: 112,
        title: "Path Sum",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/path-sum/",
        why: "Fear-Buster #6: Introduces top-down state passing — subtract node.val as you walk down to a leaf.",
        hint: "If node is None -> False. If leaf (no left & no right) -> return node.val == target. Else check either child with (target - node.val).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-543",
        num: 543,
        title: "Diameter of Binary Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/diameter-of-binary-tree/",
        why: "Fear-Buster #7: Reuse Max Depth! At every node, the longest path through it is simply left_height + right_height.",
        hint: "Track best_diameter outside dfs(node). dfs returns height 1 + max(L, R), while updating best_diameter = max(best_diameter, L + R).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-572",
        num: 572,
        title: "Subtree of Another Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/subtree-of-another-tree/",
        why: "Fear-Buster #8: Composes two functions you ALREADY mastered (tree traversal + Same Tree).",
        hint: "At each node in root, check isSameTree(node, subRoot); if False, recurse on root.left OR root.right.",
        complexity: "Time O(m * n) · Space O(h)"
      },
      {
        id: "lc-102",
        num: 102,
        title: "Binary Tree Level Order Traversal",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/binary-tree-level-order-traversal/",
        why: "Your first Tree Medium — and it's just ONE simple `deque` loop that unlocks BFS on graphs too!",
        hint: "Use collections.deque; at each level loop for _ in range(len(q)), popleft(), collect val, and enqueue non-null children.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-235",
        num: 235,
        title: "Lowest Common Ancestor of a Binary Search Tree",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/",
        why: "Zero recursion needed! Pure BST ordering intuition: walk down until p and q split sides.",
        hint: "If both p and q are smaller than curr, go left; if both are larger, go right; the first node where they split is the LCA!",
        complexity: "Time O(h) · Space O(1)"
      },
      {
        id: "lc-98",
        num: 98,
        title: "Validate Binary Search Tree",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/validate-binary-search-tree/",
        why: "Classic top-down constraint-passing recursion (checking immediate children alone is a famous trap!).",
        hint: "Pass (low, high) bounds down recursion: left child must be in (low, node.val), right child in (node.val, high).",
        complexity: "Time O(n) · Space O(h)"
      }
    ]
  },
  {
    id: "pat-8",
    number: 8,
    title: "Graphs — Fear-Buster Grid → List → DAG Ramp",
    subtitle: "Demystify graphs in 3 layers: 2D Grid DFS -> Adjacency List + Visited Set -> Multi-source BFS & DAGs.",
    mentalModel: "A Graph is literally just a Tree that can loop back on itself! Add ONE line — `visited = set()` — so you never visit the same node twice, and every Tree DFS/BFS you just learned works identically on Graphs.",
    problems: [
      {
        id: "lc-733",
        num: 733,
        title: "Flood Fill",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/flood-fill/",
        why: "Graph Fear-Buster #1: The gentlest 2D grid DFS possible — paint 1 connected blob in 4 directions.",
        hint: "If image[sr][sc] == color return early! Otherwise DFS (r+1,c), (r-1,c), (r,c+1), (r,c-1) whenever in bounds and matching start_color.",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-1971",
        num: 1971,
        title: "Find if Path Exists in Graph",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/find-if-path-exists-in-graph/",
        why: "Graph Fear-Buster #2: Practice building an adjacency list (`defaultdict(list)`) from an edge list + BFS/DFS with `visited`.",
        hint: "Build undirected adj[u].append(v) & adj[v].append(u); run BFS/DFS from source with a visited set until you hit destination.",
        complexity: "Time O(V + E) · Space O(V + E)"
      },
      {
        id: "lc-200",
        num: 200,
        title: "Number of Islands",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/number-of-islands/",
        why: "The #1 grid interview question — and it's literally Flood Fill wrapped in a double `for r, for c` loop!",
        hint: "Scan every cell; when you hit '1', increment count and flood-fill all 4-directionally connected '1's to '0'.",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-695",
        num: 695,
        title: "Max Area of Island",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/max-area-of-island/",
        why: "Same skeleton as Number of Islands, except your DFS returns `1 + sum(4 neighbors)` to count area.",
        hint: "When grid[r][c] == 1, mark it 0 and return 1 + dfs(up) + dfs(down) + dfs(left) + dfs(right); take the max over all cells.",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-994",
        num: 994,
        title: "Rotting Oranges",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/rotting-oranges/",
        why: "Canonical Multi-Source BFS (same level-by-level `len(q)` loop from Tree Level Order!).",
        hint: "Enqueue ALL initially rotten oranges at minute 0; each BFS wave rots adjacent fresh oranges and increments minutes while fresh > 0.",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-133",
        num: 133,
        title: "Clone Graph",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/clone-graph/",
        why: "Teaches graph traversal with an `old_node -> new_node` hash map acting as your visited set.",
        hint: "Keep a dict mapping original -> clone. Before cloning neighbors, store clone[node] = Node(node.val) so cycles resolve immediately.",
        complexity: "Time O(V + E) · Space O(V)"
      },
      {
        id: "lc-207",
        num: 207,
        title: "Course Schedule",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/course-schedule/",
        why: "Cycle detection & topological sort — the exact DAG mechanic behind your Lab 01 `autograd.backward()`!",
        hint: "Use Kahn's BFS (queue all nodes with in_degree == 0, pop & decrement neighbors) and check whether visited_count == numCourses.",
        complexity: "Time O(V + E) · Space O(V + E)"
      }
    ]
  },
  {
    id: "pat-9",
    number: 9,
    title: "Heaps (Top-K) & Intervals",
    subtitle: "Stream top-k queries with Python's `heapq` and tame overlapping schedules by sorting cleanly.",
    mentalModel: "Top-K in a stream? Keep a min-heap of size K (pop whenever len > K). Overlapping intervals? Sort by start time (to merge) or end time (for greedy max non-overlapping).",
    problems: [
      {
        id: "lc-703",
        num: 703,
        title: "Kth Largest Element in a Stream",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/kth-largest-element-in-a-stream/",
        why: "Cleanest warmup for Python's `heapq` min-heap bounded to size K.",
        hint: "Maintain a min-heap of at most k items; after heappush, if len(heap) > k call heappop. The kth largest is always heap[0].",
        complexity: "Time O(log k) / add · Space O(k)"
      },
      {
        id: "lc-1046",
        num: 1046,
        title: "Last Stone Weight",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/last-stone-weight/",
        why: "Teaches the Python max-heap trick (push `-val` into `heapq`, negate back when popping).",
        hint: "Heapify [-s for s in stones]; while len > 1 pop two largest, and if unequal push -(first - second).",
        complexity: "Time O(n log n) · Space O(n)"
      },
      {
        id: "lc-215",
        num: 215,
        title: "Kth Largest Element in an Array",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/kth-largest-element-in-an-array/",
        why: "Classic Top-K selection directly related to Top-K sampling & retrieval ranking in AI systems.",
        hint: "Push elements into a min-heap capped at size k (O(n log k)) — or practice Quickselect for O(n) average.",
        complexity: "Time O(n log k) · Space O(k)"
      },
      {
        id: "lc-973",
        num: 973,
        title: "K Closest Points to Origin",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/k-closest-points-to-origin/",
        why: "Nearest-neighbor ranking by squared Euclidean distance — mirrors vector search in Lab 01 & Lab 03!",
        hint: "No sqrt needed: compare x*x + y*y. Push (-(x*x+y*y), x, y) into a heap of size k so farthest points get evicted.",
        complexity: "Time O(n log k) · Space O(k)"
      },
      {
        id: "lc-56",
        num: 56,
        title: "Merge Intervals",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/merge-intervals/",
        why: "The #1 interval template in real software & ML infrastructure interviews.",
        hint: "Sort intervals by start time. If curr.start <= merged[-1].end, extend merged[-1].end = max(...); else append curr.",
        complexity: "Time O(n log n) · Space O(n)"
      },
      {
        id: "lc-435",
        num: 435,
        title: "Non-overlapping Intervals",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/non-overlapping-intervals/",
        why: "Classic greedy scheduling invariant: always keep the interval that finishes earliest.",
        hint: "Sort by END time; if next.start < prev_end, increment removals (drop the one ending later), else update prev_end = next.end.",
        complexity: "Time O(n log n) · Space O(1)"
      }
    ]
  },
  {
    id: "pat-10",
    number: 10,
    title: "Dynamic Programming & Backtracking",
    subtitle: "Turn overlapping subproblems into clean recurrences and explore choices with pick/skip trees.",
    mentalModel: "DP = Recursion + remembering past answers (start by defining in plain English what `dp[i]` means!). Backtracking = DFS over decisions: choose -> recurse -> undo.",
    problems: [
      {
        id: "lc-70",
        num: 70,
        title: "Climbing Stairs",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/climbing-stairs/",
        why: "Cleanest entry into recurrence relations and O(1)-space bottom-up DP.",
        hint: "ways(n) = ways(n-1) + ways(n-2) — only the previous two values are needed.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-53",
        num: 53,
        title: "Maximum Subarray",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/maximum-subarray/",
        why: "Kadane's algorithm: either extend the previous subarray or start fresh at the current element.",
        hint: "At each x: cur = max(x, cur + x); best = max(best, cur).",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-198",
        num: 198,
        title: "House Robber",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/house-robber/",
        why: "Core 'take vs. skip' 1D DP state transition.",
        hint: "At each house x: new_best = max(prev1, prev2 + x), then shift prev2, prev1 = prev1, new_best.",
        complexity: "Time O(n) · Space O(1)"
      },
      {
        id: "lc-322",
        num: 322,
        title: "Coin Change",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/coin-change/",
        why: "The canonical bottom-up DP table problem (proves why greedy fails and DP wins).",
        hint: "Initialize dp = [inf] * (amount + 1) with dp[0] = 0. For each a from 1..amount, dp[a] = min(dp[a], 1 + dp[a - c]) for coins c <= a.",
        complexity: "Time O(amount * coins) · Space O(amount)"
      },
      {
        id: "lc-1143",
        num: 1143,
        title: "Longest Common Subsequence",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/longest-common-subsequence/",
        why: "The #1 2D DP table problem (sequence alignment, diff tools, and edit-distance family).",
        hint: "If text1[i] == text2[j]: dp[i][j] = 1 + dp[i+1][j+1]; else max(dp[i+1][j], dp[i][j+1]).",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-78",
        num: 78,
        title: "Subsets",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/subsets/",
        why: "Simplest backtracking template: at index i, either include nums[i] or skip it.",
        hint: "At dfs(i): record a copy of path when i == len(nums); branch 1 appends nums[i] -> dfs(i+1) -> pop(); branch 2 calls dfs(i+1).",
        complexity: "Time O(n * 2^n) · Space O(n)"
      },
      {
        id: "lc-39",
        num: 39,
        title: "Combination Sum",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/combination-sum/",
        why: "Backtracking with element reuse and pruning when remaining target < 0.",
        hint: "Pass start index i so you don't generate duplicate permutations; staying at i reuses candidates[i], advancing to i+1 skips it.",
        complexity: "Time O(2^(T/M)) · Space O(T/M)"
      }
    ]
  }
];
