def solve(s: str) -> int:
    count = 0
    run = 0
    for i in range(len(s)):
        if i > 0 and s[i] == s[i - 1]:
            run += 1
        else:
            run = 1
        count += run
    return count
