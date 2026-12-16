import sys
from typing import List


def solve(arr: List[int]) -> List[int]:
    sys.setrecursionlimit(10000)
    best: List[int] = []

    def pick(i: int, chosen: List[int], last: float) -> None:
        nonlocal best
        if i == len(arr):
            if len(chosen) > len(best):
                best = chosen
            return
        if arr[i] > last:
            pick(i + 1, chosen + [arr[i]], arr[i])
        pick(i + 1, chosen, last)

    pick(0, [], float('-inf'))
    return best
