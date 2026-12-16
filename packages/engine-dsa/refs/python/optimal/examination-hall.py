from typing import List


def solve(n: int, ops: List[Op]) -> List[int]:
    taken = []
    out = []
    for o in ops:
        if o.op == 'leave':
            taken.remove(o.a1)
            continue
        if not taken:
            taken.append(0)
            out.append(0)
            continue
        best, best_dist, at = 0, taken[0], 0
        for i in range(1, len(taken)):
            gap = (taken[i] - taken[i - 1]) // 2
            if gap > best_dist:
                best, best_dist, at = taken[i - 1] + gap, gap, i
        if n - 1 - taken[-1] > best_dist:
            best, at = n - 1, len(taken)
        taken.insert(at, best)
        out.append(best)
    return out
