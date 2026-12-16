from typing import List


def solve(regular: List[int], express: List[int], expressCost: int) -> List[int]:
    n = len(regular)
    best = [-1] * n

    def go(i: int, on_express: bool, cost: int) -> None:
        if i == n:
            return
        via_regular = cost + regular[i]
        if best[i] == -1 or via_regular < best[i]:
            best[i] = via_regular
        go(i + 1, False, via_regular)
        via_express = cost + (0 if on_express else expressCost) + express[i]
        if via_express < best[i]:
            best[i] = via_express
        go(i + 1, True, via_express)

    go(0, False, 0)
    return best
