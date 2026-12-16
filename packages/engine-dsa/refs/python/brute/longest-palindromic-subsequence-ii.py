def solve(s: str) -> int:
    def longest(i: int, j: int, last: str) -> int:
        if i >= j:
            return 0
        if s[i] == s[j] and s[i] != last:
            return 2 + longest(i + 1, j - 1, s[i])
        return max(longest(i + 1, j, last), longest(i, j - 1, last))

    return longest(0, len(s) - 1, '')
