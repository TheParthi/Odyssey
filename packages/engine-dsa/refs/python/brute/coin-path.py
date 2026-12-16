from typing import List


def solve(coins: List[int], maxJump: int) -> List[int]:
    n = len(coins)
    state = {'best': float('inf'), 'path': []}
    path = []

    def walk(i: int, cost: int) -> None:
        path.append(i + 1)
        if i == n - 1 and cost < state['best']:
            state['best'] = cost
            state['path'] = path[:]
        for j in range(i + 1, min(n - 1, i + maxJump) + 1):
            if coins[j] != -1:
                walk(j, cost + coins[j])
        path.pop()

    walk(0, coins[0])
    return state['path']
