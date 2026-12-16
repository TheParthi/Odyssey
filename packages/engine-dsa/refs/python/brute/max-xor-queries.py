from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    ans: List[int] = []
    for x, m in queries:
        best = -1
        for v in nums:
            if v <= m:
                best = max(best, x ^ v)
        ans.append(best)
    return ans
