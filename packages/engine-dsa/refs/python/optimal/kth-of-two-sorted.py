from typing import Any, List, Optional

def solve(a: List[int], b: List[int], k: int) -> int:
    if len(a) > len(b):
        return solve(b, a, k)
    m, n = len(a), len(b)
    lo, hi = max(0, k - n), min(k, m)
    inf = float('inf')
    while True:
        cut_a = (lo + hi) // 2
        cut_b = k - cut_a
        left_a = a[cut_a - 1] if cut_a > 0 else -inf
        left_b = b[cut_b - 1] if cut_b > 0 else -inf
        right_a = a[cut_a] if cut_a < m else inf
        right_b = b[cut_b] if cut_b < n else inf
        if left_a <= right_b and left_b <= right_a:
            return max(left_a, left_b)
        if left_a > right_b:
            hi = cut_a - 1
        else:
            lo = cut_a + 1
