import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)

    def end(i: int) -> int:
        best = 1
        for j in range(i):
            if nums[j] < nums[i]:
                best = max(best, end(j) + 1)
        return best

    answer = 0
    for i in range(len(nums)):
        answer = max(answer, end(i))
    return answer
