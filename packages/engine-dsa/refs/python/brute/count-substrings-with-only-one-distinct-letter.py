def solve(s: str) -> int:
    count = 0
    for i in range(len(s)):
        j = i
        while j < len(s) and s[j] == s[i]:
            count += 1
            j += 1
    return count
