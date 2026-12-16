from typing import List


def solve(banned: List[int], n: int, maxSum: int) -> int:
    b = [0] + sorted(set(banned)) + [n + 1]
    budget = maxSum
    count = 0
    for g in range(1, len(b)):
        frm = b[g - 1] + 1
        to = b[g] - 1
        if frm > to:
            continue
        lo, hi = 0, to - frm + 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if (frm + frm + mid - 1) * mid // 2 <= budget:
                lo = mid
            else:
                hi = mid - 1
        count += lo
        budget -= (frm + frm + lo - 1) * lo // 2
        if lo < to - frm + 1:
            break
    return count
