from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    answer = nums[0]
    for i in range(len(nums)):
        beaten = False
        for j in range(len(nums)):
            if nums[j] > nums[i]:
                beaten = True
        if not beaten:
            answer = nums[i]
    return answer
