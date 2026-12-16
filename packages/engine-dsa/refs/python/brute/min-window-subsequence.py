def solve(s1: str, s2: str) -> str:
    best = ""
    for i in range(len(s1)):
        for j in range(i, len(s1)):
            p = 0
            x = i
            while x <= j and p < len(s2):
                if s1[x] == s2[p]:
                    p += 1
                x += 1
            if p == len(s2):
                if best == "" or j - i + 1 < len(best):
                    best = s1[i:j + 1]
                break
    return best
