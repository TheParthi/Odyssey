def solve(n: int, m: int, k: int) -> int:
    MOD = 1000000007
    evens = m // 2
    odds = m - evens
    end_odd = [0] * (k + 1)
    end_even = [0] * (k + 1)
    end_odd[0] = odds
    end_even[0] = evens
    for _ in range(1, n):
        no = [0] * (k + 1)
        ne = [0] * (k + 1)
        for j in range(k + 1):
            no[j] = (end_odd[j] + end_even[j]) * odds % MOD
            ne[j] = end_odd[j] * evens % MOD
            if j > 0:
                ne[j] = (ne[j] + end_even[j - 1] * evens) % MOD
        end_odd, end_even = no, ne
    return (end_odd[k] + end_even[k]) % MOD
