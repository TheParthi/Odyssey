def solve(n: int) -> int:
    seen = 0
    k = 0
    while seen < n:
        k += 1
        if '9' not in str(k):
            seen += 1
    return k
