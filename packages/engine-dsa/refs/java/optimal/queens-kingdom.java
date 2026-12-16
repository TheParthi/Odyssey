import java.util.*;

class Solution {
    public int solve(int k, int[][] edges) {
        int n = edges.length + 1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n + 1], depth = new int[n + 1], order = new int[n];
        int len = 0;
        order[len++] = 1;
        for (int i = 0; i < len; i++) {
            int c = order[i];
            for (int w : adj.get(c)) if (w != parent[c]) { parent[w] = c; depth[w] = depth[c] + 1; order[len++] = w; }
        }
        int[] size = new int[n + 1];
        Arrays.fill(size, 1);
        for (int i = n - 1; i > 0; i--) size[parent[order[i]]] += size[order[i]];
        int[] gain = new int[n];
        for (int c = 1; c <= n; c++) gain[c - 1] = depth[c] - (size[c] - 1);
        Arrays.sort(gain);
        int total = 0;
        for (int i = 0; i < k; i++) total += gain[n - 1 - i];
        return total;
    }
}
