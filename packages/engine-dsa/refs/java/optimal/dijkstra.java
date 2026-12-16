import java.util.*;

class Solution {
    public double[] solve(int n, int source, int[][] edges) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[] { e[1], e[2] });
            adj.get(e[1]).add(new int[] { e[0], e[2] });
        }
        double[] dist = new double[n];
        Arrays.fill(dist, Double.POSITIVE_INFINITY);
        boolean[] done = new boolean[n];
        dist[source] = 0;
        for (int round = 0; round < n; round++) {
            int u = -1;
            for (int x = 0; x < n; x++)
                if (!done[x] && dist[x] < Double.POSITIVE_INFINITY && (u == -1 || dist[x] < dist[u])) u = x;
            if (u == -1) break;
            done[u] = true;
            for (int[] vw : adj.get(u))
                if (dist[u] + vw[1] < dist[vw[0]]) dist[vw[0]] = dist[u] + vw[1];
        }
        return dist;
    }
}
