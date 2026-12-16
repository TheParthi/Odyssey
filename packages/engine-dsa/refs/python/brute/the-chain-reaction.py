from typing import List


def solve(beacons: List[List[int]]) -> int:
    b = sorted(beacons, key=lambda p: p[0])
    n = len(b)
    best = n
    for k in range(n):
        gone = [False] * n
        lost = k
        for i in range(n - 1 - k, -1, -1):
            if gone[i]:
                continue
            for j in range(i - 1, -1, -1):
                if not gone[j] and b[i][0] - b[j][0] <= b[i][1]:
                    gone[j] = True
                    lost += 1
        best = min(best, lost)
    return best
