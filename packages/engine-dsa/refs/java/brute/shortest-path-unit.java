import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        final int INF = Integer.MAX_VALUE;
        int[] dist = new int[n];
        Arrays.fill(dist, INF);
        dist[0] = 0;
        for (int round = 1; round < n; round++) {
            for (int[] e : edges) {
                int u = e[0], v = e[1];
                if (dist[u] != INF && dist[u] + 1 < dist[v]) dist[v] = dist[u] + 1;
                if (dist[v] != INF && dist[v] + 1 < dist[u]) dist[u] = dist[v] + 1;
            }
        }
        for (int i = 0; i < n; i++) if (dist[i] == INF) dist[i] = -1;
        return dist;
    }
}
