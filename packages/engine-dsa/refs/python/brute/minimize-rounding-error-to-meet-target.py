from typing import List


def solve(prices: List[str], target: int) -> str:
    milli = [round(float(p) * 1000) for p in prices]
    n = len(milli)
    best = -1
    for mask in range(1 << n):
        s = 0
        error = 0
        for b in range(n):
            fl = milli[b] // 1000
            ce = -((-milli[b]) // 1000)
            if (mask >> b) & 1:
                s += ce
                error += ce * 1000 - milli[b]
            else:
                s += fl
                error += milli[b] - fl * 1000
        if s == target and (best == -1 or error < best):
            best = error
    if best == -1:
        return '-1'
    return '%d.%03d' % (best // 1000, best % 1000)
