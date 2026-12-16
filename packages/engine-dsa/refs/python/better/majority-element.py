from typing import List


def solve(nums: List[int]) -> int:
    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    answer = nums[0]
    for value, c in count.items():
        if c * 2 > len(nums):
            answer = value
    return answer
