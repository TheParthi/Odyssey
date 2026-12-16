from typing import Any, List, Optional

def solve(weights: List[int], w1: int, w2: int) -> int:
    def best(i, r1, r2):
        if i == len(weights):
            return 0
        res = best(i + 1, r1, r2)
        if weights[i] <= r1:
            res = max(res, weights[i] + best(i + 1, r1 - weights[i], r2))
        if weights[i] <= r2:
            res = max(res, weights[i] + best(i + 1, r1, r2 - weights[i]))
        return res

    return best(0, w1, w2)
