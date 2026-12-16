def solve(s: str, k: int) -> int:
    n = len(s)
    answer = 0
    for i in range(n):
        count: dict = {}
        for j in range(i, n):
            ch = s[j]
            count[ch] = count.get(ch, 0) + 1
            if count[ch] >= k:
                answer += n - j
                break
    return answer
