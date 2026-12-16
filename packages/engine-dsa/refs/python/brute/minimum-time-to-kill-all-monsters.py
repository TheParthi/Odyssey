from typing import List


def solve(power: List[int]) -> int:
    n = len(power)
    killed = [False] * n

    def fight(gain: int) -> int:
        if gain == n + 1:
            return 0
        best = -1
        for i in range(n):
            if not killed[i]:
                days = (power[i] + gain - 1) // gain
                killed[i] = True
                total = days + fight(gain + 1)
                killed[i] = False
                if best == -1 or total < best:
                    best = total
        return best

    return fight(1)
