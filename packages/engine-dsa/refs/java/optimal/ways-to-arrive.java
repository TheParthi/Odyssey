import java.util.*;

class Solution {
    public int solve(int n, int[][] roads) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] r : roads) {
            adj.get(r[0]).add(new int[]{r[1], r[2]});
            adj.get(r[1]).add(new int[]{r[0], r[2]});
        }
        long INF = Long.MAX_VALUE;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        long[] ways = new long[n];
        boolean[] done = new boolean[n];
        dist[0] = 0;
        ways[0] = 1;
        for (int round = 0; round < n; round++) {
            int u = -1;
            for (int x = 0; x < n; x++) {
                if (!done[x] && dist[x] < INF && (u == -1 || dist[x] < dist[u])) u = x;
            }
            if (u == -1) break;
            done[u] = true;
            for (int[] e : adj.get(u)) {
                int v = e[0];
                long d = dist[u] + e[1];
                if (d < dist[v]) {
                    dist[v] = d;
                    ways[v] = ways[u];
                } else if (d == dist[v]) {
                    ways[v] = (ways[v] + ways[u]) % 1000000007L;
                }
            }
        }
        return (int) ways[n - 1];
    }
}
