from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> int:
    used = [False] * len(bikes)

    def assign(i):
        if i == len(workers):
            return 0
        best = float('inf')
        for j in range(len(bikes)):
            if not used[j]:
                d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])
                used[j] = True
                best = min(best, d + assign(i + 1))
                used[j] = False
        return best

    return assign(0)
