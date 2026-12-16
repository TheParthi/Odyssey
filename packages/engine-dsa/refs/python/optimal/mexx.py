from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    dp = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        seen = [False] * (n + 2)
        mex = 0
        for j in range(i, n):
            if nums[j] < n + 2:
                seen[nums[j]] = True
            while seen[mex]:
                mex += 1
            dp[i] = max(dp[i], mex + dp[j + 1])
    return dp[0]
