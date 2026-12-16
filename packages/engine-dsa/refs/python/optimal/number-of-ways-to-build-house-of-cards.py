def solve(n: int) -> int:
    ways = [0] * (n + 1)
    ways[0] = 1
    k = 1
    while 3 * k - 1 <= n:
        cards = 3 * k - 1
        for s in range(n, cards - 1, -1):
            ways[s] += ways[s - cards]
        k += 1
    return ways[n]
