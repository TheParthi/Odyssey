from typing import List


def solve(flights: List[List[int]], days: List[List[int]]) -> int:
    n, k = len(flights), len(days[0])

    def go(city: int, week: int) -> int:
        if week == k:
            return 0
        best = 0
        for nxt in range(n):
            if nxt == city or flights[city][nxt] == 1:
                best = max(best, days[nxt][week] + go(nxt, week + 1))
        return best

    return go(0, 0)
