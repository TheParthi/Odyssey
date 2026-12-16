import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        final long MOD = 1000000007L;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        int[] order = new int[n];
        int len = 0;
        order[len++] = 0;
        for (int i = 0; i < len; i++) {
            int node = order[i];
            for (int next : adj.get(node)) if (next != parent[node] && next != 0) { parent[next] = node; order[len++] = next; }
        }
        long[] white = new long[n], black = new long[n];
        Arrays.fill(white, 1); Arrays.fill(black, 1);
        for (int i = len - 1; i >= 0; i--) {
            int node = order[i], p = parent[node];
            if (p >= 0) {
                white[p] = white[p] * ((white[node] + black[node]) % MOD) % MOD;
                black[p] = black[p] * white[node] % MOD;
            }
        }
        return (int) ((white[0] + black[0]) % MOD);
    }
}
