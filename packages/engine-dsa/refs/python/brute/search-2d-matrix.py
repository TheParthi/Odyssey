from typing import List


def solve(mat: List[List[int]], target: int) -> bool:
    for row in mat:
        for x in row:
            if x == target:
                return True
    return False
