from typing import Any, List, Optional


def solve(deadline: List[int], profit: List[int]) -> List[int]:
    order = sorted(range(len(profit)), key=lambda i: -profit[i])
    slot = [-1] * (max(deadline) + 1)
    count = total = 0
    for j in order:
        for t in range(deadline[j], 0, -1):
            if slot[t] == -1:
                slot[t] = j
                count += 1
                total += profit[j]
                break
    return [count, total]