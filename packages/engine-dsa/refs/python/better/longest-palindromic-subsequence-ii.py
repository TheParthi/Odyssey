def solve(s: str) -> int:
    memo = {}

    def longest(i: int, j: int, last: str) -> int:
        if i >= j:
            return 0
        key = (i, j, last)
        if key in memo:
            return memo[key]
        if s[i] == s[j] and s[i] != last:
            best = 2 + longest(i + 1, j - 1, s[i])
        else:
            best = max(longest(i + 1, j, last), longest(i, j - 1, last))
        memo[key] = best
        return best

    return longest(0, len(s) - 1, '')
