def solve(a: int, b: int) -> int:
    count = 0
    for x in range(a, b + 1):
        s = str(x)
        good = True
        for k in range(1, len(s)):
            if s[k] == s[k - 1]:
                good = False
                break
        if good:
            count += 1
    return count
