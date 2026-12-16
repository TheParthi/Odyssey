import java.util.*;

class Solution {
    public int solve(int n, int k, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        int[] order = new int[n];
        int len = 1;
        for (int h = 0; h < len; h++) {
            int x = order[h];
            for (int y : adj.get(x)) if (y != parent[x]) { parent[y] = x; order[len++] = y; }
        }
        int hi = n / (k + 1), lo = 1;
        int[] sz = new int[n];
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            Arrays.fill(sz, 1);
            int pieces = 0;
            for (int h = n - 1; h >= 0; h--) {
                int v = order[h];
                if (sz[v] >= mid) pieces++;
                else if (h > 0) sz[parent[v]] += sz[v];
            }
            if (pieces >= k + 1) lo = mid; else hi = mid - 1;
        }
        return lo;
    }
}
