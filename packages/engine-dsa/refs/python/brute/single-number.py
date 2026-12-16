from typing import List


def solve(nums: List[int]) -> int:
    answer = -1
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count == 1:
            answer = x
    return answer
