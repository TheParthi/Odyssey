import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private int[] color;
    private int n, m;

    public boolean solve(int n, int m, int[][] edges) {
        this.n = n;
        this.m = m;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        color = new int[n];
        Arrays.fill(color, -1);
        return paint(0);
    }

    private boolean paint(int v) {
        if (v == n) return true;
        for (int c = 0; c < m; c++) {
            boolean clash = false;
            for (int w : adj.get(v)) if (color[w] == c) { clash = true; break; }
            if (clash) continue;
            color[v] = c;
            if (paint(v + 1)) return true;
            color[v] = -1;
        }
        return false;
    }
}
