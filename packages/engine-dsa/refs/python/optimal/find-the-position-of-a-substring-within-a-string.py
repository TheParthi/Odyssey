def solve(text: str, pattern: str) -> int:
    m = len(pattern)
    lps = [0] * m
    length = 0
    for k in range(1, m):
        while length > 0 and pattern[k] != pattern[length]:
            length = lps[length - 1]
        if pattern[k] == pattern[length]:
            length += 1
        lps[k] = length
    j = 0
    for i, ch in enumerate(text):
        while j > 0 and ch != pattern[j]:
            j = lps[j - 1]
        if j < m and ch == pattern[j]:
            j += 1
        if j == m:
            return i - m + 1
    return -1
