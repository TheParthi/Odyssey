import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[]{e[1], e[2]});
            adj.get(e[1]).add(new int[]{e[0], e[2]});
        }
        long INF = Long.MAX_VALUE;
        long[] dist = new long[n + 1];
        Arrays.fill(dist, INF);
        int[] parent = new int[n + 1];
        boolean[] done = new boolean[n + 1];
        dist[1] = 0;
        for (int round = 0; round < n; round++) {
            int u = 0;
            for (int x = 1; x <= n; x++) {
                if (!done[x] && dist[x] < INF && (u == 0 || dist[x] < dist[u])) u = x;
            }
            if (u == 0) break;
            done[u] = true;
            for (int[] e : adj.get(u)) {
                int v = e[0];
                long d = dist[u] + e[1];
                if (d < dist[v] || (d == dist[v] && u < parent[v])) {
                    dist[v] = d;
                    parent[v] = u;
                }
            }
        }
        if (dist[n] == INF) return new int[]{-1};
        List<Integer> path = new ArrayList<>();
        path.add(n);
        while (path.get(path.size() - 1) != 1) path.add(parent[path.get(path.size() - 1)]);
        int[] out = new int[path.size() + 1];
        out[0] = (int) dist[n];
        for (int i = 0; i < path.size(); i++) out[i + 1] = path.get(path.size() - 1 - i);
        return out;
    }
}
