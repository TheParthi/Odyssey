import java.util.*;

class Solution {
    public int[] solve(int[][] edges, int[][] queries) {
        int n = edges.length + 1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n + 1];
        int[] order = new int[n];
        int len = 0;
        order[len++] = 1;
        for (int k = 0; k < len; k++) {
            int u = order[k];
            for (int c : adj.get(u)) if (c != parent[u]) { parent[c] = u; order[len++] = c; }
        }
        long[] cnt = new long[n + 1];
        for (int k = len - 1; k > 0; k--) {
            int v = order[k];
            if (cnt[v] == 0) cnt[v] = 1;
            cnt[parent[v]] += cnt[v];
        }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) ans[q] = (int) (cnt[queries[q][0]] * cnt[queries[q][1]]);
        return ans;
    }
}
