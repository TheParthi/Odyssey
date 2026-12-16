import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n], depth = new int[n], order = new int[n];
        Arrays.fill(parent, -1);
        int len = 0;
        order[len++] = 0;
        for (int h = 0; h < len; h++) {
            int x = order[h];
            for (int y : adj.get(x)) if (y != parent[x]) { parent[y] = x; depth[y] = depth[x] + 1; order[len++] = y; }
        }
        int[] size = new int[n];
        Arrays.fill(size, 1);
        for (int k = n - 1; k > 0; k--) size[parent[order[k]]] += size[order[k]];
        long[] ans = new long[n];
        for (int d : depth) ans[0] += d;
        for (int k = 1; k < n; k++) ans[order[k]] = ans[parent[order[k]]] + n - 2L * size[order[k]];
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = (int) ans[i];
        return out;
    }
}
