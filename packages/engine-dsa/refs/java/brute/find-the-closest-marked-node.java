import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int s, int[] marked) {
        long INF = Long.MAX_VALUE / 4;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        dist[s] = 0;
        for (int pass = 1; pass < n; pass++)
            for (int[] e : edges)
                if (dist[e[0]] < INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
        long best = INF;
        for (int v : marked) best = Math.min(best, dist[v]);
        return best >= INF ? -1 : (int) best;
    }
}
