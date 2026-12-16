import java.util.*;

class Solution {
    public int solve(int[][] grid, int[] start, int[] target) {
        int R = grid.length, C = grid[0].length;
        int[][] dist = new int[R][C];
        for (int[] row : dist) Arrays.fill(row, Integer.MAX_VALUE);
        dist[start[0]][start[1]] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.add(new int[] { 0, start[0], start[1] });
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        while (!pq.isEmpty()) {
            int[] t = pq.poll();
            int d = t[0], r = t[1], c = t[2];
            if (r == target[0] && c == target[1]) return d;
            if (d > dist[r][c]) continue;
            for (int[] dd : dirs) {
                int y = r + dd[0], x = c + dd[1];
                if (y < 0 || y >= R || x < 0 || x >= C || grid[y][x] == 0) continue;
                if (d + grid[y][x] < dist[y][x]) {
                    dist[y][x] = d + grid[y][x];
                    pq.add(new int[] { dist[y][x], y, x });
                }
            }
        }
        return -1;
    }
}
