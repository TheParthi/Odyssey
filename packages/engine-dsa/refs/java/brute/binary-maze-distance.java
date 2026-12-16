import java.util.*;

class Solution {
    public int solve(int[][] grid, int[] source, int[] destination) {
        int rows = grid.length, cols = grid[0].length;
        final long INF = Long.MAX_VALUE / 4;
        long[][] dist = new long[rows][cols];
        for (long[] row : dist) Arrays.fill(row, INF);
        dist[source[0]][source[1]] = 0;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    if (grid[r][c] == 0) continue;
                    long m = INF;
                    for (int[] d : dirs) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols) m = Math.min(m, dist[y][x]);
                    }
                    long best = m >= INF ? INF : 1 + m;
                    if (best < dist[r][c]) {
                        dist[r][c] = best;
                        changed = true;
                    }
                }
            }
        }
        long d = dist[destination[0]][destination[1]];
        return d >= INF ? -1 : (int) d;
    }
}
