def solve(s: str) -> str:
    best_start = best_len = start = 0
    n = len(s)
    for i in range(n + 1):
        if i == n or s[i] == ' ':
            length = i - start
            if length > best_len:
                best_start, best_len = start, length
            start = i + 1
    return s[best_start:best_start + best_len]
