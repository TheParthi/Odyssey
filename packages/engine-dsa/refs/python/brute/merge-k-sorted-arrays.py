from typing import List


def solve(arr: List[List[int]]) -> List[int]:
    all_vals = []
    for row in arr:
        for v in row:
            all_vals.append(v)
    all_vals.sort()
    return all_vals
