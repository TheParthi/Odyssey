from typing import List


def solve(sentence: List[str], rows: int, cols: int) -> int:
    n = len(sentence)
    nxt = [0] * n
    times = [0] * n
    for i in range(n):
        w, used, done = i, 0, 0
        while used + len(sentence[w]) <= cols:
            used += len(sentence[w]) + 1
            w += 1
            if w == n:
                w = 0
                done += 1
        nxt[i] = w
        times[i] = done
    count = 0
    w = 0
    for _ in range(rows):
        count += times[w]
        w = nxt[w]
    return count
