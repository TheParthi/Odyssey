import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[][] g = new int[rows][];
        for (int r = 0; r < rows; r++) g[r] = grid[r].clone();
        int minutes = 0;
        while (true) {
            int[][] next = new int[rows][];
            for (int r = 0; r < rows; r++) next[r] = g[r].clone();
            boolean changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    if (g[r][c] != 1) continue;
                    for (int[] d : dirs) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] == 2) {
                            next[r][c] = 2;
                            changed = true;
                        }
                    }
                }
            }
            if (!changed) break;
            g = next;
            minutes++;
        }
        for (int[] row : g) for (int v : row) if (v == 1) return -1;
        return minutes;
    }
}
