from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            product = 1
            for t in range(i, j + 1):
                product = product * nums[t] % 2
            if product == 0:
                count += 1
    return count
