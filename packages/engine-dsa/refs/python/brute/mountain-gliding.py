from typing import List


def solve(heights: List[int]) -> int:
    n = len(heights)
    order = sorted(range(n), key=lambda i: heights[i])
    dp = [0] * n
    answer = 0
    for i in order:
        best = 0
        j = i - 1
        while j >= 0 and heights[j] < heights[i]:
            best = max(best, dp[j])
            j -= 1
        j = i + 1
        while j < n and heights[j] < heights[i]:
            best = max(best, dp[j])
            j += 1
        dp[i] = best + 1
        answer = max(answer, dp[i])
    return answer
