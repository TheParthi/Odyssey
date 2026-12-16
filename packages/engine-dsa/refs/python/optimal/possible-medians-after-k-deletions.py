from typing import List


def solve(nums: List[int], K: int) -> List[int]:
    a = sorted(nums)
    m = (len(a) - K + 1) // 2
    out = []
    for p in range(m - 1, m + K):
        if not out or out[-1] != a[p]:
            out.append(a[p])
    return out
