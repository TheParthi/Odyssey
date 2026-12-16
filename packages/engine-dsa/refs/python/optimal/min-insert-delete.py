def solve(str1: str, str2: str) -> int:
    n = len(str2)
    prev = list(range(n + 1))
    for i in range(1, len(str1) + 1):
        cur = [i] + [0] * n
        for j in range(1, n + 1):
            if str1[i - 1] == str2[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1])
        prev = cur
    return prev[n]
