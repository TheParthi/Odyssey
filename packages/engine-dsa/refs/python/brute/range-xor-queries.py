from typing import Any, List, Optional

def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    answer = []
    for a, b in queries:
        acc = 0
        for i in range(a - 1, b):
            acc ^= nums[i]
        answer.append(acc)
    return answer
