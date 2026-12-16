from typing import List


def solve(start: str, end: str, step: int) -> List[str]:
    out = []
    y = int(start[0:4])
    m = int(start[5:7])
    d = int(start[8:10])
    gap = 0
    cur = start
    base = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    while cur <= end:
        if gap % step == 0:
            out.append(cur)
        leap = (y % 4 == 0 and y % 100 != 0) or y % 400 == 0
        length = 29 if (m == 2 and leap) else base[m - 1]
        d += 1
        if d > length:
            d = 1
            m += 1
        if m > 12:
            m = 1
            y += 1
        gap += 1
        cur = '%04d-%02d-%02d' % (y, m, d)
    return out
