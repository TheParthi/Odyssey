from typing import List


def solve(books: List[int]) -> int:
    n = len(books)
    dp = [0] * n
    st = []
    best = 0
    for i in range(n):
        while st and books[st[-1]] - st[-1] >= books[i] - i:
            st.pop()
        p = st[-1] if st else -1
        cnt = min(books[i], i + 1) if p == -1 else i - p
        dp[i] = (2 * books[i] - cnt + 1) * cnt // 2
        if p != -1:
            dp[i] += dp[p]
        st.append(i)
        best = max(best, dp[i])
    return best
