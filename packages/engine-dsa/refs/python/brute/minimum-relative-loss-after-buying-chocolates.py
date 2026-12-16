from typing import List


def solve(prices: List[int], queries: List[List[int]]) -> List[int]:
    out: List[int] = []
    for k, m in queries:
        loss = [p if p <= k else 2 * k - p for p in prices]
        loss.sort()
        out.append(sum(loss[:m]))
    return out
