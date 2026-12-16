from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    answer = []
    for i in range(len(nums) - 1):
        value = 0
        for b in range(7):
            if (nums[i] >> b) & 1 or (nums[i + 1] >> b) & 1:
                value += 1 << b
        answer.append(value)
    return answer
