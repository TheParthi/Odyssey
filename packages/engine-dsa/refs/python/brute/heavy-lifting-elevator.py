from typing import List


def solve(x: int, weights: List[int]) -> int:
    loads = []
    best = len(weights)

    def place(i):
        nonlocal best
        if i == len(weights):
            best = min(best, len(loads))
            return
        for r in range(len(loads)):
            if loads[r] + weights[i] <= x:
                loads[r] += weights[i]
                place(i + 1)
                loads[r] -= weights[i]
        loads.append(weights[i])
        place(i + 1)
        loads.pop()

    place(0)
    return best
