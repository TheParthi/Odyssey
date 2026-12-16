from typing import Any, List, Optional


def solve(greed: List[int], cookies: List[int]) -> int:
    g, c = sorted(greed), sorted(cookies)
    child = 0
    for size in c:
        if child < len(g) and size >= g[child]:
            child += 1
    return child
