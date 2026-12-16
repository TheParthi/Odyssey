from typing import List


def solve(arity: int, groups: List[List[int]]) -> Result:
    held = []
    counts = []
    for group in groups:
        nxt = []
        for value in held:
            nxt.append(value)
        for value in group:
            nxt.append(value)
        held = nxt
        counts.append(len(held))
        if len(held) >= arity:
            total = 0
            for k in range(arity):
                total += held[k]
            return Result(counts, total)
    return None
