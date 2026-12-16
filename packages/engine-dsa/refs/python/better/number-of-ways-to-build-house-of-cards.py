def solve(n: int) -> int:
    memo = {}

    def count(k: int, left: int) -> int:
        if left == 0:
            return 1
        if 3 * k - 1 > left:
            return 0
        key = (k, left)
        if key in memo:
            return memo[key]
        ways = count(k + 1, left - (3 * k - 1)) + count(k + 1, left)
        memo[key] = ways
        return ways

    return count(1, n)
