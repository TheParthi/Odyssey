from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)

    def hop(i):
        if i == n - 1:
            return 0
        best = 0
        for j in range(i + 1, n):
            best = max(best, (j - i) * nums[j] + hop(j))
        return best

    return hop(0)
