import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private int[] tin, low;
    private boolean[] cut;
    private int timer = 0;

    private void dfs(int u, int parent) {
        tin[u] = low[u] = timer++;
        int children = 0;
        for (int v : adj.get(u)) {
            if (v == parent) continue;
            if (tin[v] == -1) {
                dfs(v, u);
                low[u] = Math.min(low[u], low[v]);
                if (low[v] >= tin[u] && parent != -1) cut[u] = true;
                children++;
            } else {
                low[u] = Math.min(low[u], tin[v]);
            }
        }
        if (parent == -1 && children > 1) cut[u] = true;
    }

    public int[] solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        tin = new int[n];
        low = new int[n];
        cut = new boolean[n];
        Arrays.fill(tin, -1);
        for (int s = 0; s < n; s++) if (tin[s] == -1) dfs(s, -1);
        List<Integer> points = new ArrayList<>();
        for (int u = 0; u < n; u++) if (cut[u]) points.add(u);
        if (points.isEmpty()) return new int[]{-1};
        return points.stream().mapToInt(Integer::intValue).toArray();
    }
}
