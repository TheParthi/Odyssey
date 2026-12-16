from typing import List


def solve(prices: List[str], target: int) -> str:
    fracs = []
    low = 0
    for p in prices:
        milli = round(float(p) * 1000)
        low += milli // 1000
        if milli % 1000 != 0:
            fracs.append(milli % 1000)
    if target < low or target > low + len(fracs):
        return '-1'
    ups = target - low
    fracs.sort(reverse=True)
    error = 0
    for i, f in enumerate(fracs):
        error += 1000 - f if i < ups else f
    return '%d.%03d' % (error // 1000, error % 1000)
