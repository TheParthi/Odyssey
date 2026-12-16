from typing import List


def solve(n: int, manager: List[int]) -> List[int]:
    count = [0] * n
    for v in range(2, n + 1):
        boss = manager[v - 2]
        while boss != 0:
            count[boss - 1] += 1
            boss = 0 if boss == 1 else manager[boss - 2]
    return count
