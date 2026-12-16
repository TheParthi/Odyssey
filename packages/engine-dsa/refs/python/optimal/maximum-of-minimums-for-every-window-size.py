from typing import List


def solve(arr: List[int]) -> List[int]:
    n = len(arr)
    left = [-1] * n
    right = [n] * n
    st = []
    for i in range(n):
        while st and arr[st[-1]] >= arr[i]:
            st.pop()
        if st:
            left[i] = st[-1]
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):
        while st and arr[st[-1]] >= arr[i]:
            st.pop()
        if st:
            right[i] = st[-1]
        st.append(i)
    ans = [0] * (n + 1)
    for i in range(n):
        ln = right[i] - left[i] - 1
        ans[ln] = max(ans[ln], arr[i])
    for ln in range(n - 1, 0, -1):
        ans[ln] = max(ans[ln], ans[ln + 1])
    return ans[1:]
