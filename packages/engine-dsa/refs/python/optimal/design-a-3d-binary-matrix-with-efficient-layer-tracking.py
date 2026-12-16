import heapq
from typing import List


def solve(n: int, ops: List[Op]) -> List[int]:
    on = [0] * (n * n * n)
    count = [0] * n
    heap = [-x for x in range(n)]
    heapq.heapify(heap)
    answers = []
    for o in ops:
        if o.op == 'activate' or o.op == 'deactivate':
            x, y, z = o.a1, o.a2, o.a3
            at = (x * n + y) * n + z
            act = 1 if o.op == 'activate' else 0
            if on[at] == act:
                continue
            on[at] = act
            count[x] += 1 if act else -1
            heapq.heappush(heap, -(count[x] * n + x))
        else:
            while (-heap[0]) // n != count[(-heap[0]) % n]:
                heapq.heappop(heap)
            answers.append((-heap[0]) % n)
    return answers
