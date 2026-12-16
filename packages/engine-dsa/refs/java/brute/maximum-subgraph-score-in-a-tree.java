import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private int[] good;

    private int grow(int x, int from) {
        int score = good[x] == 1 ? 1 : -1;
        for (int y : adj.get(x)) {
            if (y != from) score += Math.max(0, grow(y, x));
        }
        return score;
    }

    public int[] solve(int n, int[][] edges, int[] good) {
        this.good = good;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] ans = new int[n];
        for (int r = 0; r < n; r++) ans[r] = grow(r, -1);
        return ans;
    }
}
