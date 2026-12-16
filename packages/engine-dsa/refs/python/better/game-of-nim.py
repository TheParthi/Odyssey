from typing import List


def solve(piles: List[int]) -> bool:
    memo = {}

    def can_win(state):
        key = tuple(sorted(state))
        if key in memo:
            return memo[key]
        result = False
        i = 0
        while i < len(state) and not result:
            take = 1
            while take <= state[i] and not result:
                state[i] -= take
                nxt = can_win(state)
                state[i] += take
                if not nxt:
                    result = True
                take += 1
            i += 1
        memo[key] = result
        return result

    return can_win(piles[:])
