from typing import List


def solve(length: int, ops: List[Op]) -> List[int]:
    hist = [[] for _ in range(length)]
    snap_id = 0
    out = []
    for o in ops:
        if o.op == 'set':
            h = hist[o.a1]
            if h and h[-1][0] == snap_id:
                h[-1][1] = o.a2
            else:
                h.append([snap_id, o.a2])
        elif o.op == 'snap':
            out.append(snap_id)
            snap_id += 1
        else:
            h = hist[o.a1]
            lo, hi, ans = 0, len(h) - 1, 0
            while lo <= hi:
                mid = (lo + hi) >> 1
                if h[mid][0] <= o.a2:
                    ans = h[mid][1]
                    lo = mid + 1
                else:
                    hi = mid - 1
            out.append(ans)
    return out
