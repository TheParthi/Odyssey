from typing import Any, List, Optional


def solve(m: int, n: int) -> int:
    size = m * n
    dist = [-1] * (2 * size)
    done = [False] * (2 * size)
    dist[0] = 1
    while True:
        best = -1
        for s in range(2 * size):
            if not done[s] and dist[s] >= 0 and (best == -1 or dist[s] < dist[best]):
                best = s
        if best == -1:
            return -1
        done[best] = True
        cell = best % size
        i, j = cell // n, cell % n
        if i == m - 1 and j == n - 1:
            return dist[best]
        odd = best < size
        step = 1 if odd else -1
        for d in range(2):
            ni = i + step if d == 0 else i
            nj = j if d == 0 else j + step
            if 0 <= ni < m and 0 <= nj < n:
                nxt = (size if odd else 0) + ni * n + nj
                cost = dist[best] + (ni + 1) * (nj + 1)
                if dist[nxt] == -1 or cost < dist[nxt]:
                    dist[nxt] = cost
