from typing import List


def solve(windows: List[int], h: int) -> int:
    if len(windows) > h:
        return -1
    top = max(windows)
    for k in range(1, top):
        hours = 0
        for v in windows:
            hours += -(-v // k)
        if hours <= h:
            return k
    return top
