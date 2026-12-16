from typing import Any, List, Optional

def solve(jobs: List[int], k: int) -> int:
    order = sorted(jobs, reverse=True)
    loads = [0] * k
    best = sum(order)

    def assign(i):
        nonlocal best
        if i == len(order):
            best = min(best, max(loads))
            return
        for w in range(k):
            if loads[w] + order[i] >= best:
                continue
            loads[w] += order[i]
            assign(i + 1)
            loads[w] -= order[i]
            if loads[w] == 0:
                break

    assign(0)
    return best
