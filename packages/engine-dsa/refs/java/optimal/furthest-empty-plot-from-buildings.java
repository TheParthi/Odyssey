import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        int[][] dist = new int[n][n];
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c] == 1) queue.add(new int[] { r, c });
                else dist[r][c] = -1;
            }
        }
        if (queue.isEmpty() || queue.size() == n * n) return -1;
        int[] dr = { 1, -1, 0, 0 }, dc = { 0, 0, 1, -1 };
        int best = -1;
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int d = 0; d < 4; d++) {
                int nr = cell[0] + dr[d], nc = cell[1] + dc[d];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[cell[0]][cell[1]] + 1;
                    best = dist[nr][nc];
                    queue.add(new int[] { nr, nc });
                }
            }
        }
        return best;
    }
}
