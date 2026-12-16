from typing import Any, List, Optional


def solve(windows: List[int], queries: List[int]) -> List[int]:
    order = list(windows)
    for q in queries:
        at = order.index(q)
        order.pop(at)
        order.insert(0, q)
    return order
