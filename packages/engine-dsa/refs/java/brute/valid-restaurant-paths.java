import java.util.*;

class Solution {
    public int solve(int m, int[] a, int[][] edges) {
        int n = a.length;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        List<Integer> order = new ArrayList<>();
        order.add(0);
        for (int k = 0; k < order.size(); k++) {
            int u = order.get(k);
            for (int v : adj.get(u)) {
                if (v != parent[u]) {
                    parent[v] = u;
                    order.add(v);
                }
            }
        }
        int count = 0;
        for (int leaf = 1; leaf < n; leaf++) {
            if (adj.get(leaf).size() != 1) continue;
            int run = 0, worst = 0;
            for (int v = leaf; v != -1; v = parent[v]) {
                run = a[v] == 1 ? run + 1 : 0;
                worst = Math.max(worst, run);
            }
            if (worst <= m) count++;
        }
        return count;
    }
}
