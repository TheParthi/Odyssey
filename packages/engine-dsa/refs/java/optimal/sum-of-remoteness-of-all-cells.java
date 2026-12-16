import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        boolean[][] seen = new boolean[n][n];
        long all = 0, total = 0;
        for (int[] row : grid) for (int v : row) if (v != -1) all += v;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        for (int sr = 0; sr < n; sr++) {
            for (int sc = 0; sc < n; sc++) {
                if (grid[sr][sc] == -1 || seen[sr][sc]) continue;
                seen[sr][sc] = true;
                ArrayDeque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[] { sr, sc });
                long size = 0, sum = 0;
                while (!stack.isEmpty()) {
                    int[] t = stack.pop();
                    size++;
                    sum += grid[t[0]][t[1]];
                    for (int[] d : dirs) {
                        int nr = t[0] + d[0], nc = t[1] + d[1];
                        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] != -1 && !seen[nr][nc]) {
                            seen[nr][nc] = true;
                            stack.push(new int[] { nr, nc });
                        }
                    }
                }
                total += size * (all - sum);
            }
        }
        return (int) total;
    }
}
