from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    MOD = 1000000007
    answer = []
    for x, gap in queries:
        total = 0
        for j in range(x, len(nums), gap):
            total = (total + nums[j]) % MOD
        answer.append(total)
    return answer
