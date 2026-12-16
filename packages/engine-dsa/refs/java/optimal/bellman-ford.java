import java.util.*;

class Solution {
    public int[] solve(int V, int[][] edges, int S) {
        final long INF = 1_000_000_000L;
        long[] dist = new long[V];
        Arrays.fill(dist, INF);
        dist[S] = 0;
        for (int round = 1; round < V; round++) {
            for (int[] e : edges) {
                if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
            }
        }
        for (int[] e : edges) {
            if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) return new int[]{-1};
        }
        int[] out = new int[V];
        for (int i = 0; i < V; i++) out[i] = (int) dist[i];
        return out;
    }
}
