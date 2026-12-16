import java.util.*;

class Solution {
    List<List<int[]>> adj = new ArrayList<>();
    boolean[] seen;
    int best = -1;
    void dfs(int city, int left, int cost) {
        if (left == 0) { best = Math.max(best, cost); return; }
        for (int[] e : adj.get(city)) {
            if (!seen[e[0]]) { seen[e[0]] = true; dfs(e[0], left - 1, cost + e[1]); seen[e[0]] = false; }
        }
    }
    public int solve(int n, int[][] highways, int k) {
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] h : highways) { adj.get(h[0]).add(new int[]{h[1], h[2]}); adj.get(h[1]).add(new int[]{h[0], h[2]}); }
        seen = new boolean[n];
        for (int s = 0; s < n; s++) { seen[s] = true; dfs(s, k, 0); seen[s] = false; }
        return best;
    }
}
