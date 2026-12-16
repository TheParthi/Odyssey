import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        boolean[][] seen = new boolean[n][n];
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.add(new int[]{grid[0][0], 0, 0});
        seen[0][0] = true;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!pq.isEmpty()) {
            int[] top = pq.poll();
            int t = top[0], r = top[1], c = top[2];
            if (r == n - 1 && c == n - 1) return t;
            for (int[] d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x]) {
                    seen[y][x] = true;
                    pq.add(new int[]{Math.max(t, grid[y][x]), y, x});
                }
            }
        }
        return -1;
    }
}
