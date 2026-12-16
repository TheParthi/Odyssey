import heapq
from typing import List


def solve(ops: List[Op]) -> List[int]:
    nxt = 1
    heap = []
    in_heap = set()
    out = []
    for o in ops:
        if o.op == 'pop':
            if not heap:
                out.append(nxt)
                nxt += 1
            else:
                x = heapq.heappop(heap)
                in_heap.discard(x)
                out.append(x)
        else:
            num = o.a1
            if num >= nxt or num in in_heap:
                continue
            in_heap.add(num)
            heapq.heappush(heap, num)
    return out
