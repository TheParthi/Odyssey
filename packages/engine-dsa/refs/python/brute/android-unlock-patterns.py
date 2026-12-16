from typing import Any, List, Optional

def solve(m: int, n: int) -> int:
    def crossed(a, b):
        if ((a - 1) % 3 + (b - 1) % 3) % 2 == 0 and ((a - 1) // 3 + (b - 1) // 3) % 2 == 0:
            return (a + b) // 2
        return 0
    used = [False] * 10
    count = 0

    def walk(cur, length):
        nonlocal count
        if length >= m:
            count += 1
        if length == n:
            return
        used[cur] = True
        for nxt in range(1, 10):
            c = crossed(cur, nxt)
            if not used[nxt] and (c == 0 or used[c]):
                walk(nxt, length + 1)
        used[cur] = False

    for s in range(1, 10):
        walk(s, 1)
    return count
