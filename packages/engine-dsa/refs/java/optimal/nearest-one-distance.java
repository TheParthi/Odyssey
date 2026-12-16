import java.util.*;

class Solution {
    public int[][] solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dist = new int[rows][cols];
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            Arrays.fill(dist[r], -1);
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 1) {
                    dist[r][c] = 0;
                    queue.add(new int[]{r, c});
                }
            }
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : dirs) {
                int y = cell[0] + d[0], x = cell[1] + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && dist[y][x] == -1) {
                    dist[y][x] = dist[cell[0]][cell[1]] + 1;
                    queue.add(new int[]{y, x});
                }
            }
        }
        return dist;
    }
}
