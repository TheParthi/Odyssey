import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        boolean[][] seen = new boolean[rows][cols];
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                boolean edge = r == 0 || c == 0 || r == rows - 1 || c == cols - 1;
                if (edge && grid[r][c] == 1) {
                    seen[r][c] = true;
                    queue.add(new int[]{r, c});
                }
            }
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : dirs) {
                int y = cell[0] + d[0], x = cell[1] + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] == 1 && !seen[y][x]) {
                    seen[y][x] = true;
                    queue.add(new int[]{y, x});
                }
            }
        }
        int count = 0;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (grid[r][c] == 1 && !seen[r][c]) count++;
        return count;
    }
}
