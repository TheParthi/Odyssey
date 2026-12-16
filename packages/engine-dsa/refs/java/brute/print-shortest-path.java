import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        final long INF = Long.MAX_VALUE / 4;
        long[] dist = new long[n + 1];
        Arrays.fill(dist, INF);
        dist[1] = 0;
        for (int round = 1; round < n; round++) {
            for (int[] e : edges) {
                int a = e[0], b = e[1], w = e[2];
                if (dist[a] + w < dist[b]) dist[b] = dist[a] + w;
                if (dist[b] + w < dist[a]) dist[a] = dist[b] + w;
            }
        }
        if (dist[n] >= INF) return new int[] { -1 };
        List<Integer> path = new ArrayList<>();
        path.add(n);
        while (path.get(path.size() - 1) != 1) {
            int v = path.get(path.size() - 1);
            int best = 0;
            for (int[] e : edges) {
                int a = e[0], b = e[1], w = e[2];
                if (b == v && dist[a] + w == dist[v] && (best == 0 || a < best)) best = a;
                if (a == v && dist[b] + w == dist[v] && (best == 0 || b < best)) best = b;
            }
            path.add(best);
        }
        int[] out = new int[path.size() + 1];
        out[0] = (int) dist[n];
        for (int i = 0; i < path.size(); i++) out[i + 1] = path.get(path.size() - 1 - i);
        return out;
    }
}
