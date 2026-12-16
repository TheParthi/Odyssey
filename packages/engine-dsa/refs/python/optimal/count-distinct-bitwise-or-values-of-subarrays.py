from typing import List


def solve(arr: List[int]) -> int:
    seen = set()
    ending = set()
    for x in arr:
        ending = {x} | {v | x for v in ending}
        seen |= ending
    return len(seen)
