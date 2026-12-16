from typing import List


def solve(bt: List[int]) -> int:
    best = float("inf")

    def try_order(order, left):
        nonlocal best
        if not left:
            clock = waited = 0
            for b in order:
                waited += clock
                clock += b
            best = min(best, waited)
            return
        for k in range(len(left)):
            try_order(order + [left[k]], left[:k] + left[k + 1:])

    try_order([], bt)
    return best // len(bt)
