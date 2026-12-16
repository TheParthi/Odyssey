def solve(s: str, k: int) -> int:
    n = len(s)
    answer = 0
    for i in range(n):
        for j in range(i, n):
            count: dict = {}
            for p in range(i, j + 1):
                count[s[p]] = count.get(s[p], 0) + 1
            if max(count.values()) >= k:
                answer += 1
    return answer
