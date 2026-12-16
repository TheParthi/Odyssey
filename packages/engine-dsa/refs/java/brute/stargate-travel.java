class Solution {
    public int solve(int n, int[][] stargates, int[][] time) {
        int[] best = new int[n + 1];
        java.util.Arrays.fill(best, -1);
        best[1] = 0;
        for (int round = 1; round < n; round++) {
            for (int[] g : stargates) {
                for (int dir = 0; dir < 2; dir++) {
                    int u = dir == 0 ? g[0] : g[1], v = dir == 0 ? g[1] : g[0], w = g[2];
                    if (best[u] != -1) {
                        int leave = best[u];
                        boolean moved = true;
                        while (moved) {
                            moved = false;
                            for (int t : time[u - 1]) if (t == leave) { leave++; moved = true; break; }
                        }
                        if (best[v] == -1 || leave + w < best[v]) best[v] = leave + w;
                    }
                }
            }
        }
        return best[n];
    }
}
