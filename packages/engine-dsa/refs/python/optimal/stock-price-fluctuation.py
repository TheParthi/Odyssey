import heapq
from typing import List


def solve(ops: List[Op]) -> List[int]:
    price = {}
    latest = 0
    low, high = [], []
    out = []
    for o in ops:
        if o.op == 'update':
            price[o.a1] = o.a2
            latest = max(latest, o.a1)
            heapq.heappush(low, (o.a2, o.a1))
            heapq.heappush(high, (-o.a2, o.a1))
        elif o.op == 'current':
            out.append(price[latest])
        elif o.op == 'maximum':
            while -high[0][0] != price[high[0][1]]:
                heapq.heappop(high)
            out.append(-high[0][0])
        else:
            while low[0][0] != price[low[0][1]]:
                heapq.heappop(low)
            out.append(low[0][0])
    return out
