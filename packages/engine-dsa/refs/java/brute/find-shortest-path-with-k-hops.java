import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private boolean[] onPath;
    private List<Integer> weights = new ArrayList<>();
    private long best = -1;
    private int d, k;

    public int solve(int n, int[][] edges, int s, int d, int k) {
        this.d = d;
        this.k = k;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[]{e[1], e[2]});
            adj.get(e[1]).add(new int[]{e[0], e[2]});
        }
        onPath = new boolean[n];
        explore(s);
        return (int) best;
    }

    private void explore(int node) {
        if (node == d) {
            List<Integer> w = new ArrayList<>(weights);
            w.sort(Collections.reverseOrder());
            long total = 0;
            for (int i = k; i < w.size(); i++) total += w.get(i);
            if (best == -1 || total < best) best = total;
            return;
        }
        onPath[node] = true;
        for (int[] e : adj.get(node)) {
            if (!onPath[e[0]]) {
                weights.add(e[1]);
                explore(e[0]);
                weights.remove(weights.size() - 1);
            }
        }
        onPath[node] = false;
    }
}
