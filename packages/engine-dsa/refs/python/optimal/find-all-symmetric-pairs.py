from typing import List


def solve(pairs: List[List[int]]) -> List[List[int]]:
    seen = set()
    result = []
    for a, b in pairs:
        if (b, a) in seen:
            result.append([a, b])
        seen.add((a, b))
    return result
