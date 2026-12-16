import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] reach = new int[rows][cols], sum = new int[rows][cols];
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int total = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) continue;
                total++;
                boolean[][] seen = new boolean[rows][cols];
                seen[r][c] = true;
                ArrayDeque<int[]> q = new ArrayDeque<>();
                q.add(new int[] { r, c, 0 });
                while (!q.isEmpty()) {
                    int[] cell = q.poll();
                    for (int[] d : dirs) {
                        int y = cell[0] + d[0], x = cell[1] + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] == 0) {
                            seen[y][x] = true;
                            reach[y][x]++;
                            sum[y][x] += cell[2] + 1;
                            q.add(new int[] { y, x, cell[2] + 1 });
                        }
                    }
                }
            }
        }
        int best = -1;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (grid[r][c] == 0 && reach[r][c] == total && (best == -1 || sum[r][c] < best)) best = sum[r][c];
        return best;
    }
}
