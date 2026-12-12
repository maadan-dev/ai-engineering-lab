// Verified 40-Problem Core DSA Gym (8 Interview Patterns + Spaced Repetition)
// Every LeetCode slug, problem number, title, and difficulty verified via LeetCode GraphQL.
// Zero solution code — only pattern rationale, complexity targets, and optional 1-line invariant hints.

window.AI_LAB_DSA = [
  {
    id: "pat-1",
    number: 1,
    title: "Arrays & Hashing",
    subtitle: "Turn O(n^2) nested loops into O(n) lookups with hash maps and sets.",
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
    subtitle: "Eliminate extra memory and quadratic scans using opposite-end or fast/slow indices.",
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
    subtitle: "Master pointer rewiring, dummy heads, and Floyd's fast/slow cycle detection cleanly.",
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
      }
    ]
  },
  {
    id: "pat-7",
    number: 7,
    title: "Trees — Recursion, DFS & BFS",
    subtitle: "Think recursively on subtrees and traverse level-by-level with a deque.",
    problems: [
      {
        id: "lc-226",
        num: 226,
        title: "Invert Binary Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/invert-binary-tree/",
        why: "Cleanest possible test of recursive base case + subtree leap of faith.",
        hint: "If root is None return None; swap root.left and root.right, recursively invert both, and return root.",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-104",
        num: 104,
        title: "Maximum Depth of Binary Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/maximum-depth-of-binary-tree/",
        why: "Core post-order DFS return-value pattern.",
        hint: "Base case: None -> 0. Otherwise 1 + max(depth(left), depth(right)).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-100",
        num: 100,
        title: "Same Tree",
        difficulty: "Easy",
        url: "https://leetcode.com/problems/same-tree/",
        why: "Dual-tree lockstep recursion.",
        hint: "Both None -> True; one None or values differ -> False; recurse on (p.left, q.left) and (p.right, q.right).",
        complexity: "Time O(n) · Space O(h)"
      },
      {
        id: "lc-102",
        num: 102,
        title: "Binary Tree Level Order Traversal",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/binary-tree-level-order-traversal/",
        why: "The canonical BFS queue pattern (snapshot len(queue) per level).",
        hint: "Use collections.deque; at each level loop for _ in range(len(q)), popleft(), collect val, and enqueue children.",
        complexity: "Time O(n) · Space O(n)"
      },
      {
        id: "lc-98",
        num: 98,
        title: "Validate Binary Search Tree",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/validate-binary-search-tree/",
        why: "Classic top-down constraint-passing recursion (checking immediate children alone is a trap!).",
        hint: "Pass (low, high) bounds down recursion: left child must be in (low, node.val), right child in (node.val, high).",
        complexity: "Time O(n) · Space O(h)"
      }
    ]
  },
  {
    id: "pat-8",
    number: 8,
    title: "Graphs & DP Essentials",
    subtitle: "Grid DFS/BFS, topological sort (just like Lab 01 autograd!), and 1D Dynamic Programming.",
    problems: [
      {
        id: "lc-200",
        num: 200,
        title: "Number of Islands",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/number-of-islands/",
        why: "The #1 grid connected-components DFS/BFS problem in tech interviews.",
        hint: "Scan every cell; when you hit '1', increment count and flood-fill (DFS/BFS) all 4-directionally connected '1's to visited/'0'.",
        complexity: "Time O(m * n) · Space O(m * n)"
      },
      {
        id: "lc-133",
        num: 133,
        title: "Clone Graph",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/clone-graph/",
        why: "Teaches graph traversal with an old_node -> new_node hash map to prevent infinite cycles.",
        hint: "Keep a dict mapping original -> clone. Before cloning neighbors, store clone[node] = Node(node.val) so cycles resolve immediately.",
        complexity: "Time O(V + E) · Space O(V)"
      },
      {
        id: "lc-207",
        num: 207,
        title: "Course Schedule",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/course-schedule/",
        why: "Cycle detection & topological sort — the exact DAG mechanic behind autograd.backward()!",
        hint: "Use Kahn's BFS (in-degree queue) or 3-state DFS (unvisited, visiting, visited). A back-edge to a 'visiting' node means a cycle.",
        complexity: "Time O(V + E) · Space O(V + E)"
      },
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
        id: "lc-198",
        num: 198,
        title: "House Robber",
        difficulty: "Medium",
        url: "https://leetcode.com/problems/house-robber/",
        why: "Core 'take vs. skip' 1D DP state transition.",
        hint: "At each house x: new_best = max(prev1, prev2 + x), then shift prev2, prev1 = prev1, new_best.",
        complexity: "Time O(n) · Space O(1)"
      }
    ]
  }
];
