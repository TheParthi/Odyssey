import java.util.*;

class Solution {
    public int solve(int[][] grid, int[] start, int[] target) {
        int R = grid.length, C = grid[0].length;
        long INF = Long.MAX_VALUE;
        long[][] cost = new long[R][C];
        for (long[] row : cost) Arrays.fill(row, INF);
        cost[start[0]][start[1]] = 0;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < R; r++)
                for (int c = 0; c < C; c++) {
                    if (cost[r][c] == INF) continue;
                    for (int[] d : dirs) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < R && x >= 0 && x < C && grid[y][x] > 0 && cost[r][c] + grid[y][x] < cost[y][x]) {
                            cost[y][x] = cost[r][c] + grid[y][x];
                            changed = true;
                        }
                    }
                }
        }
        long t = cost[target[0]][target[1]];
        return t == INF ? -1 : (int) t;
    }
}
