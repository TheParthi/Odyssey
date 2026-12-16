def solve(s: str) -> str:
    a = list(s)
    n = len(a)
    for i in range(n):
        starts = i == 0 or s[i - 1] == ' '
        ends = i == n - 1 or s[i + 1] == ' '
        if a[i] != ' ' and (starts or ends):
            a[i] = a[i].upper()
    return ''.join(a)
