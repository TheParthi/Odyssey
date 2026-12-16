from typing import Any, List, Optional

def solve(arr1: List[int], arr2: List[int]) -> float:
    a, b = (arr1, arr2) if len(arr1) <= len(arr2) else (arr2, arr1)
    total = len(a) + len(b)
    half = (total + 1) // 2
    lo, hi = 0, len(a)
    inf = float('inf')
    while True:
        cut1 = lo + (hi - lo) // 2
        cut2 = half - cut1
        l1 = a[cut1 - 1] if cut1 > 0 else -inf
        r1 = a[cut1] if cut1 < len(a) else inf
        l2 = b[cut2 - 1] if cut2 > 0 else -inf
        r2 = b[cut2] if cut2 < len(b) else inf
        if l1 <= r2 and l2 <= r1:
            if total % 2 == 1:
                return float(max(l1, l2))
            return (max(l1, l2) + min(r1, r2)) / 2
        if l1 > r2:
            hi = cut1 - 1
        else:
            lo = cut1 + 1
