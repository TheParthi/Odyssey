from typing import Any, List, Optional

def solve(quality: List[int], wage: List[int], k: int) -> float:
    best = float('inf')

    def pick(start, count, sum_q, ratio):
        nonlocal best
        if count == k:
            best = min(best, ratio * sum_q)
            return
        for i in range(start, len(quality)):
            pick(i + 1, count + 1, sum_q + quality[i], max(ratio, wage[i] / quality[i]))

    pick(0, 0, 0, 0)
    return best
