import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[][] dist = new int[3][];
        int src = 0;
        for (int round = 0; round < 3; round++) {
            int[] d = new int[n];
            Arrays.fill(d, -1);
            d[src] = 0;
            int[] q = new int[n];
            int len = 0;
            q[len++] = src;
            for (int h = 0; h < len; h++) {
                int x = q[h];
                for (int y : adj.get(x)) if (d[y] == -1) { d[y] = d[x] + 1; q[len++] = y; }
            }
            dist[round] = d;
            int best = 0;
            for (int i = 1; i < n; i++) if (d[i] > d[best]) best = i;
            src = best;
        }
        int[] out = new int[n];
        for (int k = 0; k < n; k++) out[k] = Math.max(dist[1][k], dist[2][k]);
        return out;
    }
}
