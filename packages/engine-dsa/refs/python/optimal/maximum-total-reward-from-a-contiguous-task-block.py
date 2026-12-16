from typing import List


def solve(tasks: List[List[int]]) -> int:
    ms = [0]
    cs = [0]
    head = 0
    D = SD = DL = 0
    best = None
    for r in range(1, len(tasks) + 1):
        D += tasks[r - 1][0]
        SD += D
        DL += tasks[r - 1][1]
        while head + 1 < len(ms) and ms[head + 1] * r + cs[head + 1] >= ms[head] * r + cs[head]:
            head += 1
        v = DL - SD + ms[head] * r + cs[head]
        if best is None or v > best:
            best = v
        m = D
        c = SD - DL - r * D
        while len(ms) - head >= 2 and (cs[-2] - c) * (ms[-1] - ms[-2]) <= (cs[-2] - cs[-1]) * (m - ms[-2]):
            ms.pop()
            cs.pop()
        ms.append(m)
        cs.append(c)
    return best
