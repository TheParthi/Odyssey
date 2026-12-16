from typing import List


def solve(n: int, m: int, group: List[int], beforeItems: List[List[int]]) -> List[int]:
    gid = [m + i if g == -1 else g for i, g in enumerate(group)]
    placed = [False] * n
    order: List[int] = []
    while len(order) < n:
        start = -1
        for i in range(n):
            free = not placed[i] and all(placed[b] for b in beforeItems[i])
            outside_done = all(
                gid[t] != gid[i] or all(placed[b] or gid[b] == gid[i] for b in beforeItems[t])
                for t in range(n)
            )
            if free and outside_done:
                start = i
                break
        if start == -1:
            return []
        g = gid[start]
        left = sum(1 for x in gid if x == g)
        while left > 0:
            nxt = -1
            for j in range(n):
                if not placed[j] and gid[j] == g and all(placed[b] for b in beforeItems[j]):
                    nxt = j
                    break
            if nxt == -1:
                return []
            placed[nxt] = True
            order.append(nxt)
            left -= 1
    return order
