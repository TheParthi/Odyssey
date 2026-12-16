from typing import Any, List, Optional

from functools import cmp_to_key


def solve(values: List[int], weights: List[int], capacity: int) -> float:
    order = sorted(range(len(values)), key=cmp_to_key(lambda a, b: values[b] * weights[a] - values[a] * weights[b]))
    room, total = capacity, 0.0
    for i in order:
        if room == 0:
            break
        take = min(weights[i], room)
        total += values[i] * take / weights[i]
        room -= take
    return total
