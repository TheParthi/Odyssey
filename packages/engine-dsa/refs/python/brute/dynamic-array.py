from typing import List


def solve(nums: List[int]) -> str:
    n = len(nums)
    MAX = 10
    block = [0] * MAX
    pos = 0
    for i in range(n):
        block[i] = nums[pos]
        pos += 1
    out = ""
    for i in range(n):
        out = str(block[i]) if i == 0 else out + " " + str(block[i])
    return out
