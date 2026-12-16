from typing import Any, List, Optional
import heapq

def solve(operations: List[str], values: List[int]) -> str:
    stack, queue, heap = [], [], []
    head = 0
    is_stack = is_queue = is_pq = True
    for op, x in zip(operations, values):
        if op == 'INSERT':
            stack.append(x)
            queue.append(x)
            heapq.heappush(heap, -x)
            continue
        if is_stack:
            is_stack = len(stack) > 0 and stack.pop() == x
        if is_queue:
            is_queue = head < len(queue) and queue[head] == x
            head += 1
        if is_pq:
            is_pq = len(heap) > 0 and -heapq.heappop(heap) == x
    alive = []
    if is_stack:
        alive.append('STACK')
    if is_queue:
        alive.append('QUEUE')
    if is_pq:
        alive.append('MAX_PRIORITY_QUEUE')
    if not alive:
        return 'IMPOSSIBLE'
    if len(alive) > 1:
        return 'AMBIGUOUS'
    return alive[0]
