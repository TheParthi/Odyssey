import java.util.*;

class Solution {
    public int solve(int n, int[][] highways, int discounts) {
        List<int[]>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] h : highways) {
            adj[h[0]].add(new int[] { h[1], h[2] });
            adj[h[1]].add(new int[] { h[0], h[2] });
        }
        int INF = Integer.MAX_VALUE;
        int[][] dist = new int[n][discounts + 1];
        for (int[] row : dist) Arrays.fill(row, INF);
        dist[0][0] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.add(new int[] { 0, 0, 0 });
        while (!pq.isEmpty()) {
            int[] t = pq.poll();
            int d = t[0], city = t[1], used = t[2];
            if (city == n - 1) return d;
            if (d > dist[city][used]) continue;
            for (int[] e : adj[city]) {
                int nx = e[0], toll = e[1];
                if (d + toll < dist[nx][used]) {
                    dist[nx][used] = d + toll;
                    pq.add(new int[] { d + toll, nx, used });
                }
                if (used < discounts && d + toll / 2 < dist[nx][used + 1]) {
                    dist[nx][used + 1] = d + toll / 2;
                    pq.add(new int[] { d + toll / 2, nx, used + 1 });
                }
            }
        }
        return -1;
    }
}
