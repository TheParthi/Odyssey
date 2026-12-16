from typing import List


def solve(nums: List[int]) -> str:
    n = len(nums)
    memory = [0, 0] + nums
    p = 2
    line = ""
    for i in range(n):
        line = line + str(memory[p + i])
        if i < n - 1:
            line = line + " "
    return line
