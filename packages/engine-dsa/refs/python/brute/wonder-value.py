def solve(s: str) -> int:
    total = 0
    for j in range(len(s)):
        if s[j] != 'o':
            continue
        left = 0
        for i in range(j - 1):
            if s[i] == 'v' and s[i + 1] == 'v':
                left += 1
        right = 0
        for i in range(j + 1, len(s) - 1):
            if s[i] == 'v' and s[i + 1] == 'v':
                right += 1
        total += left * right
    return total
