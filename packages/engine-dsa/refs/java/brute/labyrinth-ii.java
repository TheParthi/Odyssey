import java.util.*;

class Solution {
    public int solve(String[] grid, int r, int c, int maxLeft, int maxRight) {
        int rows = grid.length, cols = grid[0].length(), unreached = rows * cols;
        int[][] lefts = new int[rows][cols];
        for (int[] row : lefts) Arrays.fill(row, unreached);
        lefts[r][c] = 0;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int y = 0; y < rows; y++)
                for (int x = 0; x < cols; x++) {
                    int v = lefts[y][x];
                    if (v == unreached) continue;
                    if (y > 0 && grid[y - 1].charAt(x) == '.' && v < lefts[y - 1][x]) { lefts[y - 1][x] = v; changed = true; }
                    if (y + 1 < rows && grid[y + 1].charAt(x) == '.' && v < lefts[y + 1][x]) { lefts[y + 1][x] = v; changed = true; }
                    if (x + 1 < cols && grid[y].charAt(x + 1) == '.' && v < lefts[y][x + 1]) { lefts[y][x + 1] = v; changed = true; }
                    if (x > 0 && grid[y].charAt(x - 1) == '.' && v + 1 < lefts[y][x - 1]) { lefts[y][x - 1] = v + 1; changed = true; }
                }
        }
        int count = 0;
        for (int y = 0; y < rows; y++)
            for (int x = 0; x < cols; x++) {
                long used = lefts[y][x];
                if (used < unreached && used <= maxLeft && used + x - c <= maxRight) count++;
            }
        return count;
    }
}
