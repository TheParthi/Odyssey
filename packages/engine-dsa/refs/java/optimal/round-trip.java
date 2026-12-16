import java.util.*;

class Solution {
    List<List<int[]>> adj;
    int[] tin, low;
    boolean[] bridge;
    int timer = 0;

    void dfs(int u, int via) {
        tin[u] = low[u] = ++timer;
        for (int[] p : adj.get(u)) {
            int w = p[0], k = p[1];
            if (tin[w] == 0) {
                dfs(w, k);
                low[u] = Math.min(low[u], low[w]);
                if (low[w] > tin[u]) bridge[k] = true;
            } else if (k != via) low[u] = Math.min(low[u], tin[w]);
        }
    }

    public int[] solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int k = 0; k < edges.length; k++) {
            adj.get(edges[k][0]).add(new int[] {edges[k][1], k});
            adj.get(edges[k][1]).add(new int[] {edges[k][0], k});
        }
        tin = new int[n + 1]; low = new int[n + 1]; bridge = new boolean[edges.length];
        for (int s = 1; s <= n; s++) if (tin[s] == 0) dfs(s, -1);
        int e = -1;
        for (int k = 0; k < edges.length; k++) if (!bridge[k]) { e = k; break; }
        if (e == -1) return new int[0];
        int a = edges[e][0], b = edges[e][1];
        int[] dist = new int[n + 1];
        Arrays.fill(dist, -1);
        dist[a] = 0;
        ArrayDeque<Integer> q = new ArrayDeque<>();
        q.add(a);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int[] p : adj.get(u)) if (p[1] != e && dist[p[0]] == -1) { dist[p[0]] = dist[u] + 1; q.add(p[0]); }
        }
        List<Integer> trip = new ArrayList<>();
        trip.add(a); trip.add(b);
        int cur = b;
        while (cur != a) {
            int best = Integer.MAX_VALUE;
            for (int[] p : adj.get(cur)) if (p[1] != e && dist[p[0]] == dist[cur] - 1) best = Math.min(best, p[0]);
            cur = best;
            trip.add(cur);
        }
        int[] out = new int[trip.size()];
        for (int i = 0; i < out.length; i++) out[i] = trip.get(i);
        return out;
    }
}
