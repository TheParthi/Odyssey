import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private int[] tin, low;
    private int timer = 0;
    private final List<int[]> bridges = new ArrayList<>();

    private void dfs(int u, int parentEdge) {
        tin[u] = low[u] = timer++;
        for (int[] e : adj.get(u)) {
            int v = e[0], i = e[1];
            if (i == parentEdge) continue;
            if (tin[v] == -1) {
                dfs(v, i);
                low[u] = Math.min(low[u], low[v]);
                if (low[v] > tin[u]) bridges.add(new int[]{Math.min(u, v), Math.max(u, v)});
            } else {
                low[u] = Math.min(low[u], tin[v]);
            }
        }
    }

    public int[][] solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < edges.length; i++) {
            adj.get(edges[i][0]).add(new int[]{edges[i][1], i});
            adj.get(edges[i][1]).add(new int[]{edges[i][0], i});
        }
        tin = new int[n];
        low = new int[n];
        Arrays.fill(tin, -1);
        for (int s = 0; s < n; s++) if (tin[s] == -1) dfs(s, -1);
        bridges.sort((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));
        return bridges.toArray(new int[0][]);
    }
}
