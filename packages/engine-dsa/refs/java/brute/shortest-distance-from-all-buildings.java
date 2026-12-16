import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        int total = 0;
        for (int[] row : grid) for (int v : row) if (v == 1) total++;
        long best = -1;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 0) continue;
                boolean[][] seen = new boolean[rows][cols];
                seen[r][c] = true;
                int[] qy = new int[rows * cols], qx = new int[rows * cols], qd = new int[rows * cols];
                int head = 0, tail = 0;
                qy[tail] = r; qx[tail] = c; qd[tail] = 0; tail++;
                int found = 0;
                long sum = 0;
                while (head < tail) {
                    int cy = qy[head], cx = qx[head], cd = qd[head];
                    head++;
                    for (int[] d : dirs) {
                        int y = cy + d[0], x = cx + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] != 2) {
                            seen[y][x] = true;
                            if (grid[y][x] == 1) {
                                found++;
                                sum += cd + 1;
                            } else {
                                qy[tail] = y; qx[tail] = x; qd[tail] = cd + 1; tail++;
                            }
                        }
                    }
                }
                if (found == total && (best == -1 || sum < best)) best = sum;
            }
        return (int) best;
    }
}
