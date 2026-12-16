import java.util.*;

class Solution {
    public int solve(int x, int[] weights) {
        int n = weights.length, full = 1 << n;
        int[] rides = new int[full];
        long[] last = new long[full];
        Arrays.fill(rides, n + 1);
        rides[0] = 1;
        for (int mask = 0; mask < full; mask++) {
            for (int p = 0; p < n; p++) {
                if ((mask & (1 << p)) == 0) {
                    int next = mask | (1 << p);
                    int r = rides[mask];
                    long load = last[mask] + weights[p];
                    if (load > x) { r++; load = weights[p]; }
                    if (r < rides[next] || (r == rides[next] && load < last[next])) { rides[next] = r; last[next] = load; }
                }
            }
        }
        return rides[full - 1];
    }
}
