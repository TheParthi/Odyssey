def solve(num: str) -> str:
    value = 0
    i = 1 if num[0] == '-' else 0
    while i < len(num) and num[i] != '.':
        value = value * 10 + int(num[i])
        i += 1
    if value % 2 == 0:
        return 'even'
    return 'odd'
