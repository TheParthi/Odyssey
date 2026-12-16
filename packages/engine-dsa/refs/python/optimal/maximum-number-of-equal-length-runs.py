def solve(s: str) -> int:
    freq = {}
    best = 0
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        freq[j - i] = freq.get(j - i, 0) + 1
        best = max(best, freq[j - i])
        i = j
    return best
