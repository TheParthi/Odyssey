from typing import List


def solve(lane1: List[int], lane2: List[int]) -> int:
    n = len(lane1)
    NEG = float('-inf')
    nxt = [[NEG] * 3, [NEG] * 3]
    best = NEG
    for i in range(n - 1, -1, -1):
        cur = [[0] * 3, [0] * 3]
        for lane in range(2):
            v = lane1[i] if lane == 0 else lane2[i]
            for k in range(3):
                go = max(0, nxt[lane][k])
                if k > 0:
                    go = max(go, nxt[1 - lane][k - 1])
                cur[lane][k] = v + go
        best = max(best, cur[0][2], cur[1][1])
        nxt = cur
    return best
