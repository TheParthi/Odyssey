def solve(n: int) -> int:
    best = [0] * (n + 1)
    for i in range(2, n + 1):
        best[i] = i
        for j in range(2, i):
            if i % j == 0:
                best[i] = min(best[i], best[j] + i // j)
    return best[n]
