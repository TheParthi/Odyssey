def solve(m: int, n: int) -> int:
    skip = [[0] * 10 for _ in range(10)]
    for a, b, c in [[1, 3, 2], [4, 6, 5], [7, 9, 8], [1, 7, 4], [2, 8, 5], [3, 9, 6], [1, 9, 5], [3, 7, 5]]:
        skip[a][b] = c
        skip[b][a] = c
    used = [False] * 10

    def walk(cur, length):
        total = 1 if length >= m else 0
        if length == n:
            return total
        used[cur] = True
        for nxt in range(1, 10):
            if not used[nxt] and (skip[cur][nxt] == 0 or used[skip[cur][nxt]]):
                total += walk(nxt, length + 1)
        used[cur] = False
        return total

    return 4 * walk(1, 1) + 4 * walk(2, 1) + walk(5, 1)
