from typing import List


def solve(hp: int, damage: List[int], requirement: List[int]) -> int:
    n = len(damage)
    pre = [0]
    for d in damage:
        pre.append(pre[-1] + d)
    total = 0
    for i in range(n):
        need = pre[i + 1] + requirement[i] - hp
        lo, hi = 0, i + 1
        while lo < hi:
            mid = (lo + hi) >> 1
            if pre[mid] >= need:
                hi = mid
            else:
                lo = mid + 1
        total += i + 1 - lo
    return total
