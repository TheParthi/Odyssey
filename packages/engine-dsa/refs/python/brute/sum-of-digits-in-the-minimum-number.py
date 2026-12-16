from typing import List


def solve(nums: List[int]) -> int:
    smallest = -1
    for i in range(len(nums)):
        is_min = True
        for j in range(len(nums)):
            if nums[j] < nums[i]:
                is_min = False
        if is_min:
            smallest = nums[i]
    total = 0
    m = smallest
    while m > 0:
        total = total + (m % 10)
        m = m // 10
    return 1 if total % 2 == 0 else 0
