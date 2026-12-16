from typing import List


def solve(nums: List[int]) -> str:
    n = len(nums)
    memory = [0, 0] + nums
    p = 2
    end = p + n
    parts = []
    q = p
    while q < end:
        parts.append(str(memory[q]))
        q += 1
    return " ".join(parts)
