import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int s, int d, int k) {
        List<int[]>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) {
            adj[e[0]].add(new int[] { e[1], e[2] });
            adj[e[1]].add(new int[] { e[0], e[2] });
        }
        int[][] dist = new int[n][k + 1];
        for (int[] row : dist) Arrays.fill(row, Integer.MAX_VALUE);
        dist[s][0] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.add(new int[] { 0, s, 0 });
        while (!pq.isEmpty()) {
            int[] t = pq.poll();
            int cost = t[0], node = t[1], hops = t[2];
            if (node == d) return cost;
            if (cost > dist[node][hops]) continue;
            for (int[] e : adj[node]) {
                int nx = e[0], w = e[1];
                if (cost + w < dist[nx][hops]) {
                    dist[nx][hops] = cost + w;
                    pq.add(new int[] { cost + w, nx, hops });
                }
                if (hops < k && cost < dist[nx][hops + 1]) {
                    dist[nx][hops + 1] = cost;
                    pq.add(new int[] { cost, nx, hops + 1 });
                }
            }
        }
        return -1;
    }
}
