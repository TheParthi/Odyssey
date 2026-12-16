import java.util.*;

class Solution {
    public int solve(int n, int[][] times, int k) {
        final long INF = Long.MAX_VALUE;
        long[] dist = new long[n + 1];
        Arrays.fill(dist, INF);
        dist[k] = 0;
        for (int round = 1; round < n; round++) {
            for (int[] t : times) {
                int u = t[0], v = t[1], w = t[2];
                if (dist[u] != INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
            }
        }
        long most = 0;
        for (int v = 1; v <= n; v++) most = Math.max(most, dist[v]);
        return most == INF ? -1 : (int) most;
    }
}
