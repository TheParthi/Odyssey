from bisect import bisect_left, insort
from typing import List, Optional


def solve(ops: List[Op]) -> List[Optional[int]]:
    score = {}
    sorted_vals = []
    out = []
    for o in ops:
        if o.op == 'add':
            old = score.get(o.a1, 0)
            if old > 0:
                sorted_vals.pop(bisect_left(sorted_vals, old))
            score[o.a1] = old + o.a2
            insort(sorted_vals, old + o.a2)
            out.append(None)
        elif o.op == 'top':
            out.append(sum(sorted_vals[len(sorted_vals) - o.a1:]) if o.a1 > 0 else 0)
        else:
            old = score.pop(o.a1, None)
            if old is not None:
                sorted_vals.pop(bisect_left(sorted_vals, old))
            out.append(None)
    return out
