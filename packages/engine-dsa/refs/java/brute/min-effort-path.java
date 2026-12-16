import java.util.*;

class Solution {
    public int solve(int[][] heights) {
        int rows = heights.length, cols = heights[0].length;
        int mx = Integer.MIN_VALUE, mn = Integer.MAX_VALUE;
        for (int[] row : heights) for (int v : row) { mx = Math.max(mx, v); mn = Math.min(mn, v); }
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int lo = 0, hi = mx - mn;
        while (lo < hi) {
            int limit = (lo + hi) / 2;
            boolean[][] seen = new boolean[rows][cols];
            seen[0][0] = true;
            List<int[]> queue = new ArrayList<>();
            queue.add(new int[] { 0, 0 });
            for (int head = 0; head < queue.size(); head++) {
                int r = queue.get(head)[0], c = queue.get(head)[1];
                for (int[] d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
                    if (Math.abs(heights[y][x] - heights[r][c]) > limit) continue;
                    seen[y][x] = true;
                    queue.add(new int[] { y, x });
                }
            }
            if (seen[rows - 1][cols - 1]) hi = limit;
            else lo = limit + 1;
        }
        return lo;
    }
}
