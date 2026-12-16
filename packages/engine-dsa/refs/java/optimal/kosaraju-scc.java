import java.util.*;

class Solution {
    private List<List<Integer>> adj, radj;
    private boolean[] seen;
    private final List<Integer> order = new ArrayList<>();

    private void dfs1(int u) {
        seen[u] = true;
        for (int v : adj.get(u)) if (!seen[v]) dfs1(v);
        order.add(u);
    }

    private void dfs2(int u) {
        seen[u] = true;
        for (int v : radj.get(u)) if (!seen[v]) dfs2(v);
    }

    public int solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        radj = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            adj.add(new ArrayList<>());
            radj.add(new ArrayList<>());
        }
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            radj.get(e[1]).add(e[0]);
        }
        seen = new boolean[n];
        for (int u = 0; u < n; u++) if (!seen[u]) dfs1(u);
        seen = new boolean[n];
        int count = 0;
        for (int i = order.size() - 1; i >= 0; i--) {
            int u = order.get(i);
            if (seen[u]) continue;
            count++;
            dfs2(u);
        }
        return count;
    }
}
