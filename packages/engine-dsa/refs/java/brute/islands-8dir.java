import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 }, { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } };
        int[][] label = new int[rows][cols];
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) label[r][c] = grid[r][c] == 1 ? r * cols + c : -1;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    if (label[r][c] == -1) continue;
                    for (int[] d : dirs) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && label[y][x] != -1 && label[y][x] < label[r][c]) {
                            label[r][c] = label[y][x];
                            changed = true;
                        }
                    }
                }
            }
        }
        int islands = 0;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) if (label[r][c] == r * cols + c) islands++;
        return islands;
    }
}
