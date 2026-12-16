def solve(s: str) -> str:
    best = ""
    for i in range(len(s)):
        for j in range(i, len(s)):
            sub = s[i:j + 1]
            if sub[0] == "0" or int(sub[-1]) % 2 == 0:
                continue
            if len(sub) > len(best) or (len(sub) == len(best) and sub > best):
                best = sub
    return best
