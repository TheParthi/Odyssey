from typing import Any, List, Optional

def solve(customers: List[List[int]]) -> List[int]:
    order = sorted(range(len(customers)), key=lambda i: (customers[i][0], i))
    until = []
    room = [0] * len(customers)
    for g in order:
        r = 0
        while r < len(until) and until[r] >= customers[g][0]:
            r += 1
        if r == len(until):
            until.append(0)
        until[r] = customers[g][1]
        room[g] = r + 1
    return [len(until)] + room
