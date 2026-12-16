def solve(str1: str, str2: str) -> int:
    m = len(str2)
    row = [0] * (m + 1)
    best = 0
    for i in range(1, len(str1) + 1):
        a = str1[i - 1]
        for j in range(m, 0, -1):
            row[j] = row[j - 1] + 1 if a == str2[j - 1] else 0
            if row[j] > best:
                best = row[j]
    return best
