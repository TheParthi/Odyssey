def solve(n: int) -> int:
    MOD = 1000000007

    def go(layer, wide):
        if layer == n:
            return 1
        to_wide = go(layer + 1, True)
        to_split = go(layer + 1, False)
        if wide:
            return (2 * to_wide + to_split) % MOD
        return (to_wide + 4 * to_split) % MOD

    return (go(1, True) + go(1, False)) % MOD
