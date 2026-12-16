def solve(n: int) -> int:
    MOD = 1000000007
    coins = [6, 4, 2, 1]

    def ways(t: int, left: int) -> int:
        if t == len(coins):
            return 1 if left == 0 else 0
        total = 0
        use = 0
        while use * coins[t] <= left:
            if coins[t] == 4 and use > 2:
                break
            total = (total + ways(t + 1, left - use * coins[t])) % MOD
            use += 1
        return total

    return ways(0, n)
