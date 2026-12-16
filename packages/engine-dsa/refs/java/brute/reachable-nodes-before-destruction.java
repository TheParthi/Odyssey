import java.util.*;

class Solution {
    public int[] solve(int n, Edge[] edges, int[] destroy) {
        final long INF = Long.MAX_VALUE / 4;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        dist[0] = 0;
        for (int pass = 1; pass < n; pass++) {
            for (Edge e : edges) {
                if (dist[e.u] + e.w < dist[e.v] && dist[e.u] + e.w < destroy[e.v]) dist[e.v] = dist[e.u] + e.w;
                if (dist[e.v] + e.w < dist[e.u] && dist[e.v] + e.w < destroy[e.u]) dist[e.u] = dist[e.v] + e.w;
            }
        }
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = dist[i] < INF ? 1 : 0;
        return out;
    }
}
