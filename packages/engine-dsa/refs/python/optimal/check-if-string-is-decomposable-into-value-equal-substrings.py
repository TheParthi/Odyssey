def solve(s: str) -> bool:
    twos = 0
    i = 0
    n = len(s)
    while i < n:
        j = i
        while j < n and s[j] == s[i]:
            j += 1
        length = j - i
        if length % 3 == 1:
            return False
        if length % 3 == 2:
            twos += 1
        if twos > 1:
            return False
        i = j
    return twos == 1
