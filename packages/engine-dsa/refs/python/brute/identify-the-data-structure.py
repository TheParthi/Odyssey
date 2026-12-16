from typing import Any, List, Optional

def solve(operations: List[str], values: List[int]) -> str:
    stack, queue, pool = [], [], []
    is_stack = is_queue = is_max_pq = True
    for i in range(len(operations)):
        x = values[i]
        if operations[i] == "INSERT":
            stack.append(x)
            queue.append(x)
            pool.append(x)
            continue
        if is_stack:
            is_stack = len(stack) > 0 and stack.pop() == x
        if is_queue:
            is_queue = len(queue) > 0 and queue.pop(0) == x
        if is_max_pq:
            best = -1
            for k in range(len(pool)):
                if best == -1 or pool[k] > pool[best]:
                    best = k
            is_max_pq = best != -1 and pool.pop(best) == x
    alive = []
    if is_stack:
        alive.append("STACK")
    if is_queue:
        alive.append("QUEUE")
    if is_max_pq:
        alive.append("MAX_PRIORITY_QUEUE")
    if not alive:
        return "IMPOSSIBLE"
    if len(alive) > 1:
        return "AMBIGUOUS"
    return alive[0]
