import heapq
from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[float]:
    low, high, out = [], [], []  # low is a max-heap via negation
    for op in ops:
        if op.type == 'add':
            heapq.heappush(low, -op.value)
            heapq.heappush(high, -heapq.heappop(low))
            if len(high) > len(low):
                heapq.heappush(low, -heapq.heappop(high))
        elif len(low) > len(high):
            out.append(-low[0])
        else:
            out.append((-low[0] + high[0]) / 2)
    return out
