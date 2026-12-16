from functools import cmp_to_key
from typing import List


def solve(items: List[List[int]], capacity: int) -> float:
    order = sorted(range(len(items)), key=cmp_to_key(lambda a, b: items[b][0] * items[a][1] - items[a][0] * items[b][1]))
    room = capacity
    total = 0.0
    for idx in order:
        if room <= 0:
            break
        take = min(room, items[idx][1])
        total += items[idx][0] * take / items[idx][1]
        room -= take
    if room > 0:
        return -1
    return total
