import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length, islands = 0;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) continue;
                islands++;
                grid[r][c] = 2;
                Deque<int[]> q = new ArrayDeque<>();
                q.add(new int[] { r, c });
                while (!q.isEmpty()) {
                    int[] p = q.poll();
                    for (int[] d : dirs) {
                        int ny = p[0] + d[0], nx = p[1] + d[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1) {
                            grid[ny][nx] = 2;
                            q.add(new int[] { ny, nx });
                        }
                    }
                }
            }
        return islands;
    }
}
