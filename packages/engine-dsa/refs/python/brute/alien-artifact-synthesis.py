def solve(a: str, b: str) -> int:
    best = 0
    for i in range(len(a)):
        for j in range(len(b)):
            rows = len(a) - i
            cols = len(b) - j
            L = [[0] * (cols + 1) for _ in range(rows + 1)]
            for x in range(1, rows + 1):
                for y in range(1, cols + 1):
                    if a[i + x - 1] == b[j + y - 1]:
                        L[x][y] = L[x - 1][y - 1] + 1
                    else:
                        L[x][y] = max(L[x - 1][y], L[x][y - 1])
                    best = max(best, 4 * L[x][y] - x - y)
    return best
