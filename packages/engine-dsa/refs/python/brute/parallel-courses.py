from typing import List


def solve(n: int, relations: List[List[int]]) -> int:
    done = [False] * (n + 1)
    taken = 0
    semesters = 0
    while taken < n:
        ready = []
        for c in range(1, n + 1):
            if done[c]:
                continue
            ok = True
            for a, b in relations:
                if b == c and not done[a]:
                    ok = False
            if ok:
                ready.append(c)
        if not ready:
            return -1
        for c in ready:
            done[c] = True
        taken += len(ready)
        semesters += 1
    return semesters
