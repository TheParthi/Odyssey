from bisect import bisect_right
from typing import List


def solve(heroes: List[int], monsters: List[int], coins: List[int]) -> List[int]:
    order = sorted(range(len(monsters)), key=lambda j: monsters[j])
    power = [monsters[j] for j in order]
    pre = [0]
    for j in order:
        pre.append(pre[-1] + coins[j])
    return [pre[bisect_right(power, h)] for h in heroes]
