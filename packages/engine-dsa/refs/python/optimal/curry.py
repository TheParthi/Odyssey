from typing import List


def solve(arity: int, groups: List[List[int]]) -> Result:
    held = []
    counts = []
    for g in groups:
        held.extend(g)
        counts.append(len(held))
        if len(held) >= arity:
            return Result(counts, sum(held))
    return None
