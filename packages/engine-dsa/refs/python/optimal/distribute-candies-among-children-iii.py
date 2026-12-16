def solve(n: int, limit: int) -> int:
    def pairs(k):
        return 0 if k < 2 else k * (k - 1) // 2

    if n > 3 * limit:
        return 0
    return pairs(n + 2) - 3 * pairs(n - limit + 1) + 3 * pairs(n - 2 * limit)
