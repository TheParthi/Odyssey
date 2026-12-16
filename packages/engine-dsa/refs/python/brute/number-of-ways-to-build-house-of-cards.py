def solve(n: int) -> int:
    def count(k: int, left: int) -> int:
        if left == 0:
            return 1
        if 3 * k - 1 > left:
            return 0
        return count(k + 1, left - (3 * k - 1)) + count(k + 1, left)

    return count(1, n)
