from typing import List


def solve(nums: List[int]) -> int:
    counts = [sum(1 for y in nums if y == x) for x in nums]
    top = max(counts)
    lower = [c for c in counts if c < top]
    if not lower:
        return -1
    second = max(lower)
    answer = float("inf")
    for x, c in zip(nums, counts):
        if c == second and x < answer:
            answer = x
    return answer
