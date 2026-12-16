import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        final long INF = Long.MAX_VALUE;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        dist[0] = 0;
        for (int round = 1; round < n; round++) {
            for (int[] e : edges) {
                int u = e[0], v = e[1], w = e[2];
                if (dist[u] != INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
            }
        }
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = dist[i] == INF ? -1 : (int) dist[i];
        return out;
    }
}
