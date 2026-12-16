from typing import List


def solve(piles: List[int]) -> bool:
    def can_win(state):
        for i in range(len(state)):
            for take in range(1, state[i] + 1):
                state[i] -= take
                nxt = can_win(state)
                state[i] += take
                if not nxt:
                    return True
        return False

    return can_win(piles[:])
