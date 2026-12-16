from typing import List


def solve(ops: List[Op]) -> List[str]:
    mp = {}
    out = []
    for o in ops:
        if o.op == 'set':
            mp.setdefault(o.a1, []).append((o.a3, o.a2))
        else:
            lst = mp.get(o.a1, [])
            lo, hi, ans = 0, len(lst) - 1, ''
            while lo <= hi:
                mid = (lo + hi) >> 1
                if lst[mid][0] <= o.a3:
                    ans = lst[mid][1]
                    lo = mid + 1
                else:
                    hi = mid - 1
            out.append(ans)
    return out
