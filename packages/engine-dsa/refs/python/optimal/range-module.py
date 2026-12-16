from typing import List


def solve(ops: List[Op]) -> List[bool]:
    parts = []
    out = []
    for o in ops:
        left, right = o.a1, o.a2
        if o.op == 'add':
            before, after = [], []
            s, e = left, right
            for a, b in parts:
                if b < s:
                    before.append((a, b))
                elif a > e:
                    after.append((a, b))
                else:
                    s, e = min(s, a), max(e, b)
            parts = before + [(s, e)] + after
        elif o.op == 'remove':
            nxt = []
            for a, b in parts:
                if b <= left or a >= right:
                    nxt.append((a, b))
                else:
                    if a < left:
                        nxt.append((a, left))
                    if b > right:
                        nxt.append((right, b))
            parts = nxt
        else:
            lo, hi, hit = 0, len(parts) - 1, -1
            while lo <= hi:
                mid = (lo + hi) >> 1
                if parts[mid][0] <= left:
                    hit = mid
                    lo = mid + 1
                else:
                    hi = mid - 1
            out.append(hit >= 0 and parts[hit][1] >= right)
    return out
