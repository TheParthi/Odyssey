from typing import List


def solve(values: List[int], weights: List[int], capacity: int) -> float:
    n = len(values)
    best = 0

    def try_order(order, left):
        nonlocal best
        if len(order) == n:
            room, total = capacity, 0.0
            for i in order:
                take = min(weights[i], room)
                total += (values[i] * take) / weights[i]
                room -= take
            best = max(best, total)
            return
        for i in left:
            try_order(order + [i], [j for j in left if j != i])

    try_order([], list(range(n)))
    return best
