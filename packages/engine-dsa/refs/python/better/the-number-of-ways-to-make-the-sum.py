def solve(n: int) -> int:
    MOD = 1000000007
    coins = [6, 4, 2, 1]
    memo = {}

    def ways(t: int, left: int) -> int:
        if t == len(coins):
            return 1 if left == 0 else 0
        key = (t, left)
        if key in memo:
            return memo[key]
        total = 0
        use = 0
        while use * coins[t] <= left:
            if coins[t] == 4 and use > 2:
                break
            total = (total + ways(t + 1, left - use * coins[t])) % MOD
            use += 1
        memo[key] = total
        return total

    return ways(0, n)
