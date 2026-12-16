import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int threshold) {
        final long INF = Long.MAX_VALUE / 4;
        int best = -1, fewest = Integer.MAX_VALUE;
        for (int s = 0; s < n; s++) {
            long[] dist = new long[n];
            Arrays.fill(dist, INF);
            dist[s] = 0;
            for (int round = 1; round < n; round++) {
                for (int[] e : edges) {
                    int u = e[0], v = e[1], w = e[2];
                    if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
                    if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
                }
            }
            int count = 0;
            for (int j = 0; j < n; j++) if (j != s && dist[j] <= threshold) count++;
            if (count <= fewest) {
                best = s;
                fewest = count;
            }
        }
        return best;
    }
}
