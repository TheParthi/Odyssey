from typing import List


def solve(deadline: List[int], profit: List[int]) -> List[int]:
    n = len(profit)
    best_count = best_profit = 0
    for mask in range(1, 1 << n):
        ds, total = [], 0
        for j in range(n):
            if mask & (1 << j):
                ds.append(deadline[j])
                total += profit[j]
        ds.sort()
        fits = all(d >= k + 1 for k, d in enumerate(ds))
        if fits and total > best_profit:
            best_profit = total
            best_count = len(ds)
    return [best_count, best_profit]
