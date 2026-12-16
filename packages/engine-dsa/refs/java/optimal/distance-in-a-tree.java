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
        long[][] cnt = new long[n][k + 1];
        long pairs = 0;
        for (int h = n - 1; h >= 0; h--) {
            int v = order[h];
            cnt[v][0] = 1;
            for (int c : adj.get(v)) {
                if (c == parent[v]) continue;
                for (int d = 0; d < k; d++) pairs += cnt[c][d] * cnt[v][k - 1 - d];
                for (int d = 0; d < k; d++) cnt[v][d + 1] += cnt[c][d];
            }
        }
        return (int) pairs;
    }
}
