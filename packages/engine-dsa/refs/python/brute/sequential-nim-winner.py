from typing import Dict, List, Tuple


def solve(piles: List[int]) -> bool:
    n = len(piles)
    memo: Dict[Tuple[int, int], bool] = {}

    def wins(i: int, r: int) -> bool:
        if i == n:
            return False
        key = (i, r)
        if key in memo:
            return memo[key]
        result = False
        for t in range(1, r + 1):
            if t == r:
                nxt = wins(i + 1, piles[i + 1] if i + 1 < n else 0)
            else:
                nxt = wins(i, r - t)
            if not nxt:
                result = True
                break
        memo[key] = result
        return result

    return wins(0, piles[0])
