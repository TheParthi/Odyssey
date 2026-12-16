from typing import List


def solve(items: List[List[int]], capacity: int) -> float:
    used = [False] * len(items)
    room = capacity
    total = 0.0
    while room > 0:
        best = -1
        for i in range(len(items)):
            if not used[i] and (best == -1 or items[i][0] * items[best][1] > items[best][0] * items[i][1]):
                best = i
        if best == -1:
            return -1
        used[best] = True
        take = min(room, items[best][1])
        total += items[best][0] * take / items[best][1]
        room -= take
    return total
