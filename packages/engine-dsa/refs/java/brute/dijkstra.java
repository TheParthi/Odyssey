import java.util.*;

class Solution {
    public double[] solve(int n, int source, int[][] edges) {
        double[] dist = new double[n];
        Arrays.fill(dist, Double.POSITIVE_INFINITY);
        dist[source] = 0;
        for (int round = 1; round < n; round++)
            for (int[] e : edges) {
                int u = e[0], v = e[1], w = e[2];
                if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
                if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
            }
        return dist;
    }
}
