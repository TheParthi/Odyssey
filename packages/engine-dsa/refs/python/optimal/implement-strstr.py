def solve(haystack: str, needle: str) -> int:
    m = len(needle)
    lps = [0] * m
    length = 0
    for i in range(1, m):
        while length > 0 and needle[i] != needle[length]:
            length = lps[length - 1]
        if needle[i] == needle[length]:
            length += 1
        lps[i] = length
    j = 0
    for i, ch in enumerate(haystack):
        while j > 0 and ch != needle[j]:
            j = lps[j - 1]
        if ch == needle[j]:
            j += 1
        if j == m:
            return i - m + 1
    return -1
