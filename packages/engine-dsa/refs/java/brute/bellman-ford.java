import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private long[] dist;
    private long[] costAt;
    private boolean[] active;
    private boolean negative;

    private void walk(int node, long cost) {
        dist[node] = Math.min(dist[node], cost);
        costAt[node] = cost;
        active[node] = true;
        for (int[] e : adj.get(node)) {
            int next = e[0], w = e[1];
            if (active[next]) {
                if (cost + w - costAt[next] < 0) negative = true;
            } else walk(next, cost + w);
        }
        active[node] = false;
    }

    public int[] solve(int V, int[][] edges, int S) {
        adj = new ArrayList<>();
        for (int i = 0; i < V; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(new int[] { e[1], e[2] });
        dist = new long[V];
        Arrays.fill(dist, 1000000000L);
        costAt = new long[V];
        active = new boolean[V];
        negative = false;
        walk(S, 0);
        if (negative) return new int[] { -1 };
        int[] out = new int[V];
        for (int i = 0; i < V; i++) out[i] = (int) dist[i];
        return out;
    }
}
