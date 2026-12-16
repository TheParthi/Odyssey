from typing import List


def solve(heights: List[List[int]]) -> List[List[int]]:
    rows, cols = len(heights), len(heights[0])
    ans = [[0] * cols for _ in range(rows)]

    def scan(cells):
        st = []
        for r, c in cells:
            h = heights[r][c]
            while st and st[-1] < h:
                st.pop()
                ans[r][c] += 1
            if st:
                ans[r][c] += 1
            while st and st[-1] == h:
                st.pop()
            st.append(h)

    for r in range(rows):
        scan([(r, c) for c in range(cols - 1, -1, -1)])
    for c in range(cols):
        scan([(r, c) for r in range(rows - 1, -1, -1)])
    return ans
