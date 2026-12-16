def solve(s: str) -> bool:
    memo = {}

    def wins(t):
        if t in memo:
            return memo[t]
        result = False
        for i in range(len(t) - 1):
            if t[i] == t[i + 1]:
                continue
            nxt = t[:i] + t[i + 2:]
            if not wins(nxt):
                result = True
                break
        memo[t] = result
        return result

    return wins(s)
