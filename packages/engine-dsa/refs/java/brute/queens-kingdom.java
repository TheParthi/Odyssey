import java.util.*;

class Solution {
    int n, k, best;
    int[] parent;
    List<Integer> chosen = new ArrayList<>();

    void pick(int from) {
        if (chosen.size() == k) {
            int total = 0;
            for (int c : chosen) {
                int up = parent[c];
                while (up != 0) {
                    if (!chosen.contains(up)) total++;
                    up = parent[up];
                }
            }
            best = Math.max(best, total);
            return;
        }
        for (int c = from; c <= n; c++) {
            chosen.add(c);
            pick(c + 1);
            chosen.remove(chosen.size() - 1);
        }
    }

    public int solve(int k, int[][] edges) {
        this.k = k;
        n = edges.length + 1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        parent = new int[n + 1];
        List<Integer> order = new ArrayList<>();
        order.add(1);
        for (int i = 0; i < order.size(); i++) {
            int c = order.get(i);
            for (int w : adj.get(c)) if (w != parent[c]) { parent[w] = c; order.add(w); }
        }
        best = 0;
        pick(1);
        return best;
    }
}
