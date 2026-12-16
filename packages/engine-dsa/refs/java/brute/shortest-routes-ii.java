import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges, int[][] queries) {
        final long INF = Long.MAX_VALUE / 4;
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            long[] dist = new long[n + 1];
            Arrays.fill(dist, INF);
            dist[queries[q][0]] = 0;
            for (int round = 1; round < n; round++) {
                for (int[] e : edges) {
                    int u = e[0], v = e[1], w = e[2];
                    if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
                    if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
                }
            }
            long d = dist[queries[q][1]];
            out[q] = d >= INF ? -1 : (int) d;
        }
        return out;
    }
}
