from typing import List


def solve(n: int, fetches: List[int]) -> List[int]:
    size = n + len(fetches) + 1
    vals = list(range(n + 1))
    tree = [0] * (size + 1)
    out = []
    for k in fetches:
        lo, hi = 1, len(vals) - 1
        while lo < hi:
            mid = (lo + hi) >> 1
            removed = 0
            j = mid
            while j > 0:
                removed += tree[j]
                j -= j & -j
            if mid - removed >= k:
                hi = mid
            else:
                lo = mid + 1
        value = vals[lo]
        j = lo
        while j <= size:
            tree[j] += 1
            j += j & -j
        vals.append(value)
        out.append(value)
    return out
