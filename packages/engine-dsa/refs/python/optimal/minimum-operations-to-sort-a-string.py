def solve(s: str) -> int:
    n = len(s)
    is_sorted = True
    low = high = s[0]
    for i in range(1, n):
        if s[i] < s[i - 1]:
            is_sorted = False
        if s[i] < low:
            low = s[i]
        if s[i] > high:
            high = s[i]
    if is_sorted:
        return 0
    if n == 2:
        return -1
    if s[0] == low or s[n - 1] == high:
        return 1
    if low in s[:n - 1] or high in s[1:]:
        return 2
    return 3
