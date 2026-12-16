import java.util.*;

class Solution {
    public int[][] solve(int[][] matrix) {
        int n = matrix.length;
        List<int[]> edges = new ArrayList<>();
        for (int u = 0; u < n; u++)
            for (int v = 0; v < n; v++)
                if (u != v && matrix[u][v] != -1) edges.add(new int[] { u, v, matrix[u][v] });
        final long INF = Long.MAX_VALUE;
        int[][] out = new int[n][n];
        for (int s = 0; s < n; s++) {
            long[] dist = new long[n];
            Arrays.fill(dist, INF);
            dist[s] = 0;
            for (int round = 1; round < n; round++) {
                for (int[] e : edges) {
                    if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
                }
            }
            for (int j = 0; j < n; j++) out[s][j] = dist[j] == INF ? -1 : (int) dist[j];
        }
        return out;
    }
}
