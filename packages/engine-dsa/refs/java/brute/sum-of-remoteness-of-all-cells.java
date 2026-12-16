import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        long total = 0;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int sr = 0; sr < n; sr++)
            for (int sc = 0; sc < n; sc++) {
                if (grid[sr][sc] == -1) continue;
                boolean[][] seen = new boolean[n][n];
                seen[sr][sc] = true;
                Deque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[]{sr, sc});
                while (!stack.isEmpty()) {
                    int[] p = stack.pop();
                    for (int[] d : dirs) {
                        int nr = p[0] + d[0], nc = p[1] + d[1];
                        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] != -1 && !seen[nr][nc]) {
                            seen[nr][nc] = true;
                            stack.push(new int[]{nr, nc});
                        }
                    }
                }
                for (int x = 0; x < n; x++)
                    for (int y = 0; y < n; y++)
                        if (grid[x][y] != -1 && !seen[x][y]) total += grid[x][y];
            }
        return (int) total;
    }
}
