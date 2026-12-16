import java.util.*;

class Solution {
    private List<List<Integer>> adj = new ArrayList<>();
    private int[] sum, values;
    private List<int[]> kids = new ArrayList<>();
    private int best = 0;

    private int total(int u, int p) {
        sum[u] = values[u];
        for (int v : adj.get(u)) if (v != p) sum[u] += total(v, u);
        return sum[u];
    }

    private void insert(int x) {
        int node = 0;
        for (int b = 9; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (kids.get(node)[bit] == 0) { kids.get(node)[bit] = kids.size(); kids.add(new int[2]); }
            node = kids.get(node)[bit];
        }
    }

    private int query(int x) {
        if (kids.size() == 1) return 0;
        int node = 0, res = 0;
        for (int b = 9; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (kids.get(node)[1 - bit] != 0) { res |= 1 << b; node = kids.get(node)[1 - bit]; }
            else node = kids.get(node)[bit];
        }
        return res;
    }

    private void walk(int u, int p) {
        best = Math.max(best, query(sum[u]));
        for (int v : adj.get(u)) if (v != p) walk(v, u);
        insert(sum[u]);
    }

    public int solve(int n, int[][] edges, int[] values) {
        this.values = values;
        sum = new int[n];
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        kids.add(new int[2]);
        total(0, -1);
        walk(0, -1);
        return best;
    }
}
