from typing import List


def solve(tasks: List[List[int]]) -> int:
    n = len(tasks)
    used = [False] * n
    best = None

    def go(count, time, score):
        nonlocal best
        if count == n:
            if best is None or score > best:
                best = score
            return
        for i in range(n):
            if not used[i]:
                used[i] = True
                go(count + 1, time + tasks[i][0], score + tasks[i][1] - time - tasks[i][0])
                used[i] = False

    go(0, 0, 0)
    return best
