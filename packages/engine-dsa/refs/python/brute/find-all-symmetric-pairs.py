from typing import Any, List, Optional


def solve(pairs: List[List[int]]) -> List[List[int]]:
    result = []
    for j in range(len(pairs)):
        for i in range(j):
            if pairs[i][0] == pairs[j][1] and pairs[i][1] == pairs[j][0]:
                result.append(pairs[j])
                break
    return result
