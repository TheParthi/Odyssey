from typing import List


def solve(colors: List[int]) -> int:
    n = len(colors)
    first = [-1] * (n + 1)
    last = [-1] * (n + 1)
    for i, c in enumerate(colors):
        if first[c] == -1:
            first[c] = i
        last[c] = i
    open_ = []
    best = 0
    for i, c in enumerate(colors):
        if c == 0:
            if open_:
                return -1
            continue
        if first[c] == i:
            open_.append(c)
            best = max(best, len(open_))
        elif not open_ or open_[-1] != c:
            return -1
        if last[c] == i:
            open_.pop()
    return best
