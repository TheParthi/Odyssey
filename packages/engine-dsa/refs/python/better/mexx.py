from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    memo = [-1] * (n + 1)

    def best(i: int) -> int:
        if i == n:
            return 0
        if memo[i] != -1:
            return memo[i]
        top = 0
        seen = [False] * (n + 2)
        mex = 0
        for j in range(i, n):
            if nums[j] < n + 2:
                seen[nums[j]] = True
            while seen[mex]:
                mex += 1
            top = max(top, mex + best(j + 1))
        memo[i] = top
        return top

    return best(0)
