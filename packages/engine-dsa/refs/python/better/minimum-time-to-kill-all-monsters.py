from typing import List


def solve(power: List[int]) -> int:
    n = len(power)
    memo = [-1] * (1 << n)

    def fight(mask: int, gain: int) -> int:
        if gain == n + 1:
            return 0
        if memo[mask] != -1:
            return memo[mask]
        best = -1
        for i in range(n):
            if not (mask >> i) & 1:
                total = (power[i] + gain - 1) // gain + fight(mask | (1 << i), gain + 1)
                if best == -1 or total < best:
                    best = total
        memo[mask] = best
        return best

    return fight(0, 1)
