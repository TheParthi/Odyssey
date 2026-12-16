from typing import List


def solve(ranks: List[int]) -> int:
    chosen = ranks[0]
    count = 0
    for r in ranks[1:]:
        if r < chosen:
            chosen = r
            count += 1
    return count
