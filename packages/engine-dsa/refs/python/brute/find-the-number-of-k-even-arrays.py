def solve(n: int, m: int, k: int) -> int:
    MOD = 1000000007

    def build(i: int, prev: int, pairs: int) -> int:
        if i == n:
            return 1 if pairs == k else 0
        count = 0
        for x in range(1, m + 1):
            both = 1 if i > 0 and prev % 2 == 0 and x % 2 == 0 else 0
            count = (count + build(i + 1, x, pairs + both)) % MOD
        return count

    return build(0, 0, 0)
