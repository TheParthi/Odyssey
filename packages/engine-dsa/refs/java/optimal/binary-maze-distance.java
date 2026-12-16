import java.util.*;

class Solution {
    public int solve(int[][] grid, int[] source, int[] destination) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dist = new int[rows][cols];
        for (int[] row : dist) Arrays.fill(row, -1);
        dist[source[0]][source[1]] = 0;
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        queue.add(source);
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            int r = cell[0], c = cell[1];
            if (r == destination[0] && c == destination[1]) return dist[r][c];
            for (int[] d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
                if (grid[y][x] == 0 || dist[y][x] != -1) continue;
                dist[y][x] = dist[r][c] + 1;
                queue.add(new int[]{y, x});
            }
        }
        return -1;
    }
}
