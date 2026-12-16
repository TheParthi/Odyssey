from typing import Any, List, Optional

def _chain_length(x):
    length = 0
    while x > 2:
        count = 0
        d = 1
        while d * d <= x:
            if x % d == 0:
                count += 1 if d * d == x else 2
            d += 1
        x = count
        length += 1
    return length


def solve(nums: List[int], queries: List[Query]) -> List[int]:
    items = [[_chain_length(v), v] for v in nums]
    out = []
    for q in queries:
        if q.op == '+':
            items.append([_chain_length(q.a1), q.a1])
            continue
        best = 0
        for i in range(1, len(items)):
            if items[i][0] > items[best][0] or (items[i][0] == items[best][0] and items[i][1] < items[best][1]):
                best = i
        if q.op == '?':
            out.append(items[best][1])
        else:
            items.pop(best)
    return out
