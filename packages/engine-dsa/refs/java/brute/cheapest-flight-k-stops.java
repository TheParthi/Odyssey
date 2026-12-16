import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private boolean[] onPath;
    private long best;
    private int dst, k;

    private void fly(int city, long cost, int used) {
        if (city == dst) {
            best = Math.min(best, cost);
            return;
        }
        if (used == k + 1) return;
        onPath[city] = true;
        for (int[] e : adj.get(city)) if (!onPath[e[0]]) fly(e[0], cost + e[1], used + 1);
        onPath[city] = false;
    }

    public int solve(int n, int[][] flights, int src, int dst, int k) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] f : flights) adj.get(f[0]).add(new int[] { f[1], f[2] });
        onPath = new boolean[n];
        best = Long.MAX_VALUE;
        this.dst = dst;
        this.k = k;
        fly(src, 0, 0);
        return best == Long.MAX_VALUE ? -1 : (int) best;
    }
}
