from typing import List


def solve(strength: List[int]) -> int:
    n = len(strength)
    taken = [False] * n
    best = [float('inf')]

    def try_order(placed, time):
        if placed == n:
            if time < best[0]:
                best[0] = time
            return
        for i in range(n):
            if not taken[i]:
                taken[i] = True
                try_order(placed + 1, time + (strength[i] + placed) // (placed + 1))
                taken[i] = False

    try_order(0, 0)
    return best[0]
