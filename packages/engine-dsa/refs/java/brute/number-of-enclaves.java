import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int count = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) continue;
                boolean[][] seen = new boolean[rows][cols];
                seen[r][c] = true;
                ArrayDeque<int[]> queue = new ArrayDeque<>();
                queue.add(new int[] { r, c });
                boolean escapes = false;
                while (!queue.isEmpty() && !escapes) {
                    int[] cur = queue.poll();
                    int y = cur[0], x = cur[1];
                    if (y == 0 || x == 0 || y == rows - 1 || x == cols - 1) escapes = true;
                    for (int[] d : dirs) {
                        int ny = y + d[0], nx = x + d[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            queue.add(new int[] { ny, nx });
                        }
                    }
                }
                if (!escapes) count++;
            }
        }
        return count;
    }
}
