def solve(s: str, count: int) -> int:
    n = len(s)
    answer = 0
    for i in range(n):
        for j in range(i, n):
            freq: dict = {}
            for k in range(i, j + 1):
                freq[s[k]] = freq.get(s[k], 0) + 1
            ok = True
            for c in freq.values():
                if c != count:
                    ok = False
            if ok:
                answer += 1
    return answer
