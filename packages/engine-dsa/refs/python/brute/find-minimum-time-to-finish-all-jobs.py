from typing import Any, List, Optional

def solve(jobs: List[int], k: int) -> int:
    loads = [0] * k
    best = float('inf')

    def assign(i):
        nonlocal best
        if i == len(jobs):
            best = min(best, max(loads))
            return
        for w in range(k):
            loads[w] += jobs[i]
            assign(i + 1)
            loads[w] -= jobs[i]

    assign(0)
    return best
