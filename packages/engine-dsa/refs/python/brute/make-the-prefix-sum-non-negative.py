from typing import List


def solve(nums: List[int]) -> int:
    taken = []
    total = 0
    moves = 0
    for v in nums:
        total += v
        if v < 0:
            taken.append(v)
        if total < 0:
            worst = 0
            for k in range(1, len(taken)):
                if taken[k] < taken[worst]:
                    worst = k
            total -= taken[worst]
            taken.pop(worst)
            moves += 1
    return moves
