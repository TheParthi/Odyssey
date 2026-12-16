import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        for (int t = Math.max(grid[0][0], grid[n - 1][n - 1]); ; t++) {
            boolean[][] seen = new boolean[n][n];
            seen[0][0] = true;
            ArrayDeque<int[]> queue = new ArrayDeque<>();
            queue.add(new int[] { 0, 0 });
            while (!queue.isEmpty()) {
                int[] cur = queue.poll();
                int r = cur[0], c = cur[1];
                if (r == n - 1 && c == n - 1) return t;
                for (int[] d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x] && grid[y][x] <= t) {
                        seen[y][x] = true;
                        queue.add(new int[] { y, x });
                    }
                }
            }
        }
    }
}
