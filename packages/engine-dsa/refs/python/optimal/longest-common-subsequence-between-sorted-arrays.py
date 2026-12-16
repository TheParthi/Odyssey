from typing import List


def solve(arrays: List[List[int]]) -> List[int]:
    seen = {}
    for row in arrays:
        for x in row:
            seen[x] = seen.get(x, 0) + 1
    return [x for x in arrays[0] if seen.get(x) == len(arrays)]
