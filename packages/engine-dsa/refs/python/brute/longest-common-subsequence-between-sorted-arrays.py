from typing import List


def solve(arrays: List[List[int]]) -> List[int]:
    result: List[int] = []
    for x in arrays[0]:
        if all(x in arrays[r] for r in range(1, len(arrays))):
            result.append(x)
    return result
