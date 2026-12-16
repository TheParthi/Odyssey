import java.util.*;

class Solution {
    public int solve(int[] colors, int[][] edges) {
        int n = colors.length;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        int[] order = new int[n];
        int len = 0;
        order[len++] = 0;
        for (int h = 0; h < len; h++) {
            int x = order[h];
            for (int y : adj.get(x)) if (y != parent[x]) { parent[y] = x; order[len++] = y; }
        }
        int[] size = new int[n];
        Arrays.fill(size, 1);
        boolean[] same = new boolean[n];
        Arrays.fill(same, true);
        int best = 0;
        for (int k = n - 1; k >= 0; k--) {
            int x = order[k];
            if (same[x] && size[x] > best) best = size[x];
            int p = parent[x];
            if (p < 0) continue;
            size[p] += size[x];
            if (!same[x] || colors[x] != colors[p]) same[p] = false;
        }
        return best;
    }
}
