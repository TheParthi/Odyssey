from typing import Any, List, Optional

def solve(tasks: List[List[int]]) -> List[int]:
    n = len(tasks)
    done = [False] * n
    order = []
    time = 0
    while len(order) < n:
        pick = -1
        for i in range(n):
            if not done[i] and tasks[i][0] <= time and (pick == -1 or tasks[i][1] < tasks[pick][1]):
                pick = i
        if pick == -1:
            time = min(tasks[i][0] for i in range(n) if not done[i])
        else:
            done[pick] = True
            order.append(pick)
            time += tasks[pick][1]
    return order
