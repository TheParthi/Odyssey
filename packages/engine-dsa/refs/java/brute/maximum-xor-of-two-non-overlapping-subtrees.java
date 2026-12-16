import java.util.*;

class Solution {
    static boolean isAbove(int[] parent, int a, int b) {
        for (int x = b; x != -1; x = parent[x]) if (x == a) return true;
        return false;
    }
    public int solve(int n, int[][] edges, int[] values) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        List<Integer> order = new ArrayList<>();
        order.add(0);
        for (int k = 0; k < order.size(); k++)
            for (int v : adj.get(order.get(k)))
                if (v != 0 && parent[v] == -1) { parent[v] = order.get(k); order.add(v); }
        long[] sum = new long[n];
        for (int x = 0; x < n; x++) for (int a = x; a != -1; a = parent[a]) sum[a] += values[x];
        long best = 0;
        for (int u = 0; u < n; u++)
            for (int v = u + 1; v < n; v++)
                if (!isAbove(parent, u, v) && !isAbove(parent, v, u)) best = Math.max(best, sum[u] ^ sum[v]);
        return (int) best;
    }
}
