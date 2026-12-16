from typing import List


def solve(prob: List[float], target: int) -> float:
    n = len(prob)

    def toss(i, heads):
        if i == n:
            return 1 if heads == target else 0
        return prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads)

    return float(toss(0, 0))
