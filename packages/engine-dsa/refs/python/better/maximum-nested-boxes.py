import sys
from typing import List


def solve(boxes: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    n = len(boxes)
    memo = [0] * n

    def longest(i: int) -> int:
        if memo[i] != 0:
            return memo[i]
        best = 1
        for j in range(n):
            if boxes[j][0] > boxes[i][0] and boxes[j][1] > boxes[i][1]:
                best = max(best, 1 + longest(j))
        memo[i] = best
        return best

    answer = 0
    for i in range(n):
        answer = max(answer, longest(i))
    return answer
