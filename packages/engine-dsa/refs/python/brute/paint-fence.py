def solve(n: int, k: int) -> int:
    def paint(i, a, b):
        if i == n:
            return 1
        ways = 0
        for c in range(k):
            if c != a or c != b:
                ways += paint(i + 1, b, c)
        return ways

    return paint(0, -1, -2)
