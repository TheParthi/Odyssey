from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    cost = [0] * n
    for i in range(1, n - 1):
        cost[i] = max(0, max(nums[i - 1], nums[i + 1]) + 1 - nums[i])
    best_count = -1
    best_cost = 0

    def go(i: int, count: int, spent: int) -> None:
        nonlocal best_count, best_cost
        if i >= n - 1:
            if count > best_count or (count == best_count and spent < best_cost):
                best_count = count
                best_cost = spent
            return
        go(i + 1, count, spent)
        go(i + 2, count + 1, spent + cost[i])

    go(1, 0, 0)
    return best_cost
