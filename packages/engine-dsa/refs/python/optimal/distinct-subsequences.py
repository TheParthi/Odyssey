def solve(s: str, t: str) -> int:
    MOD = 1000000007
    ways = [0] * (len(t) + 1)
    ways[0] = 1
    for i in range(1, len(s) + 1):
        for j in range(len(t), 0, -1):
            if s[i - 1] == t[j - 1]:
                ways[j] = (ways[j] + ways[j - 1]) % MOD
    return ways[len(t)]
