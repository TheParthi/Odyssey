import java.util.*;

class Solution {
    public int[] solve(int[][] edges, int[][] queries) {
        int n = edges.length + 1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n + 1];
        List<Integer> order = new ArrayList<>();
        order.add(1);
        for (int k = 0; k < order.size(); k++)
            for (int c : adj.get(order.get(k)))
                if (c != parent[order.get(k)]) { parent[c] = order.get(k); order.add(c); }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int qx = queries[q][0], qy = queries[q][1];
            long lx = 0, ly = 0;
            for (int v = 2; v <= n; v++) {
                if (adj.get(v).size() == 1) {
                    for (int w = v; w != 0; w = parent[w]) {
                        if (w == qx) lx++;
                        if (w == qy) ly++;
                    }
                }
            }
            ans[q] = (int) (lx * ly);
        }
        return ans;
    }
}
