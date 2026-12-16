def solve(s: str) -> int:
    n = len(s)
    answer = 0
    for i in range(n):
        for j in range(i, n):
            sub = s[i:j + 1]
            if len(set(sub)) == len(sub):
                answer += 1
    return answer
