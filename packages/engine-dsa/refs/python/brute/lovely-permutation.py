from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    used = [False] * n
    best = float('inf')

    def place(i, cost):
        nonlocal best
        if i == n:
            best = min(best, cost)
            return
        for v in range(max(0, i - k), min(n - 1, i + k) + 1):
            if not used[v]:
                used[v] = True
                place(i + 1, cost + abs(nums[i] - v))
                used[v] = False

    place(0, 0)
    return best
