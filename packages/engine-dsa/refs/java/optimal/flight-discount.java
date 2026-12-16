import java.util.*;

class Solution {
    public long solve(int n, int[][] flights) {
        final long INF = Long.MAX_VALUE / 4;
        List<List<int[]>> go = new ArrayList<>(), back = new ArrayList<>();
        for (int i = 0; i <= n; i++) { go.add(new ArrayList<>()); back.add(new ArrayList<>()); }
        for (int[] f : flights) { go.get(f[0]).add(new int[] { f[1], f[2] }); back.get(f[1]).add(new int[] { f[0], f[2] }); }
        long[][] dist = new long[2][];
        for (int round = 0; round < 2; round++) {
            List<List<int[]>> adj = round == 0 ? go : back;
            long[] d = new long[n + 1];
            Arrays.fill(d, INF);
            boolean[] done = new boolean[n + 1];
            d[round == 0 ? 1 : n] = 0;
            for (int pass = 1; pass <= n; pass++) {
                int x = -1;
                for (int c = 1; c <= n; c++) if (!done[c] && d[c] < INF && (x == -1 || d[c] < d[x])) x = c;
                if (x == -1) break;
                done[x] = true;
                for (int[] e : adj.get(x)) if (d[x] + e[1] < d[e[0]]) d[e[0]] = d[x] + e[1];
            }
            dist[round] = d;
        }
        long best = INF;
        for (int[] f : flights) {
            if (dist[0][f[0]] >= INF || dist[1][f[1]] >= INF) continue;
            long cost = dist[0][f[0]] + f[2] / 2 + dist[1][f[1]];
            if (cost < best) best = cost;
        }
        return best;
    }
}
