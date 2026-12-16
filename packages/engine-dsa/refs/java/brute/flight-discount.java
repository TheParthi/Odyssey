import java.util.*;

class Solution {
    public long solve(int n, int[][] flights) {
        final long INF = Long.MAX_VALUE / 4;
        long best = INF;
        for (int k = 0; k < flights.length; k++) {
            long[] d = new long[n + 1];
            Arrays.fill(d, INF);
            d[1] = 0;
            for (int round = 1; round < n; round++) {
                for (int e = 0; e < flights.length; e++) {
                    int u = flights[e][0], v = flights[e][1], w = flights[e][2];
                    long price = e == k ? w / 2 : w;
                    if (d[u] < INF && d[u] + price < d[v]) d[v] = d[u] + price;
                }
            }
            if (d[n] < best) best = d[n];
        }
        return best;
    }
}
