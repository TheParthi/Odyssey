def solve(s: str) -> int:
    count = 0
    for i in range(len(s)):
        mask = 0
        for j in range(i, len(s)):
            mask ^= 1 << (ord(s[j]) - 97)
            if mask & (mask - 1) == 0:
                count += 1
    return count
