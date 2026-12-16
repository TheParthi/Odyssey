from typing import List


def solve(ranges: List[List[int]]) -> List[List[int]]:
    n = len(ranges)
    contains = [0] * n
    inside = [0] * n
    for i in range(n):
        for j in range(n):
            if i != j and ranges[i][0] <= ranges[j][0] and ranges[j][1] <= ranges[i][1]:
                contains[i] = 1
                inside[j] = 1
    return [contains, inside]
