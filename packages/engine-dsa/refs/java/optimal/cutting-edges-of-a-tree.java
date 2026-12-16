import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        if (n % 2 == 1) return -1;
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
        int[] size = new int[n];
        Arrays.fill(size, 1);
        int cuts = 0;
        for (int k = n - 1; k > 0; k--) {
            int x = order[k];
            size[parent[x]] += size[x];
            if (size[x] % 2 == 0) cuts++;
        }
        return cuts;
    }
}
