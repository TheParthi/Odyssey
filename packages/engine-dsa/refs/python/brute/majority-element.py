from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    answer = nums[0]
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count * 2 > n:
            answer = x
            break
    return answer
