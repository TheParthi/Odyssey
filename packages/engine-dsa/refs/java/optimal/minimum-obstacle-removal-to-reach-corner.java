import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int R = grid.length, C = grid[0].length;
        int[] dist = new int[R * C];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[0] = 0;
        Deque<Integer> dq = new ArrayDeque<>();
        dq.add(0);
        int[] dr = { -1, 1, 0, 0 }, dc = { 0, 0, -1, 1 };
        while (!dq.isEmpty()) {
            int u = dq.pollFirst();
            int r = u / C, c = u % C;
            for (int d = 0; d < 4; d++) {
                int a = r + dr[d], b = c + dc[d];
                if (a < 0 || b < 0 || a >= R || b >= C) continue;
                int w = grid[a][b], v = a * C + b;
                if (dist[u] + w < dist[v]) {
                    dist[v] = dist[u] + w;
                    if (w == 0) dq.addFirst(v); else dq.addLast(v);
                }
            }
        }
        return dist[R * C - 1];
    }
}
