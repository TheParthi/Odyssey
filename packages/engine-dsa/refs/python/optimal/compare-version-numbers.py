def solve(version1: str, version2: str) -> int:
    i = j = 0
    n1, n2 = len(version1), len(version2)
    while i < n1 or j < n2:
        x = 0
        while i < n1 and version1[i] != '.':
            x = x * 10 + int(version1[i])
            i += 1
        y = 0
        while j < n2 and version2[j] != '.':
            y = y * 10 + int(version2[j])
            j += 1
        if x != y:
            return -1 if x < y else 1
        i += 1
        j += 1
    return 0
