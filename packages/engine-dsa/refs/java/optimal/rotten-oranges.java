import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] g = new int[rows][];
        for (int r = 0; r < rows; r++) g[r] = grid[r].clone();
        List<int[]> queue = new ArrayList<>();
        int fresh = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (g[r][c] == 2) queue.add(new int[]{r, c});
                else if (g[r][c] == 1) fresh++;
            }
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        int minutes = 0;
        while (!queue.isEmpty() && fresh > 0) {
            List<int[]> next = new ArrayList<>();
            for (int[] cell : queue) {
                for (int[] d : dirs) {
                    int y = cell[0] + d[0], x = cell[1] + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] == 1) {
                        g[y][x] = 2;
                        fresh--;
                        next.add(new int[]{y, x});
                    }
                }
            }
            queue = next;
            minutes++;
        }
        return fresh == 0 ? minutes : -1;
    }
}
