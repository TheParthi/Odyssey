class Solution {
    private int n;
    private int[][] flights;
    private boolean[] seen;
    private long best, count;
    private int fewest, most;

    public int[] solve(int n, int[][] flights) {
        this.n = n;
        this.flights = flights;
        seen = new boolean[n + 1];
        best = Long.MAX_VALUE;
        count = 0;
        fewest = Integer.MAX_VALUE;
        most = 0;
        walk(1, 0, 0);
        return new int[] {(int) best, (int) (count % 1000000007L), fewest, most};
    }

    private void walk(int u, long cost, int used) {
        if (u == n) {
            if (cost < best) {
                best = cost;
                count = 1;
                fewest = used;
                most = used;
            } else if (cost == best) {
                count++;
                fewest = Math.min(fewest, used);
                most = Math.max(most, used);
            }
            return;
        }
        seen[u] = true;
        for (int[] f : flights) {
            if (f[0] == u && !seen[f[1]]) walk(f[1], cost + f[2], used + 1);
        }
        seen[u] = false;
    }
}
