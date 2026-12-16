import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private boolean[] done, onPath;

    private boolean dfs(int u) {
        done[u] = true;
        onPath[u] = true;
        for (int v : adj.get(u)) {
            if (onPath[v]) return true;
            if (!done[v] && dfs(v)) return true;
        }
        onPath[u] = false;
        return false;
    }

    public boolean solve(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        done = new boolean[n];
        onPath = new boolean[n];
        for (int s = 0; s < n; s++) {
            if (!done[s] && dfs(s)) return true;
        }
        return false;
    }
}
