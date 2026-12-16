from typing import Any, List, Optional
from collections import deque
import heapq

def solve(customers: List[List[int]]) -> List[int]:
    order = sorted(range(len(customers)), key=lambda i: (customers[i][0], i))
    busy = []
    free = []
    room = [0] * len(customers)
    rooms = 0
    for g in order:
        while busy and busy[0][0] < customers[g][0]:
            heapq.heappush(free, heapq.heappop(busy)[1])
        if free:
            room[g] = heapq.heappop(free)
        else:
            rooms += 1
            room[g] = rooms
        heapq.heappush(busy, (customers[g][1], room[g]))
    return [rooms] + room
