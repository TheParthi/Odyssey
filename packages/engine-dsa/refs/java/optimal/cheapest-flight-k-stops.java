import java.util.*;

class Solution {
    public int solve(int n, int[][] flights, int src, int dst, int k) {
        long INF = Long.MAX_VALUE / 4;
        long[] cost = new long[n];
        Arrays.fill(cost, INF);
        cost[src] = 0;
        for (int round = 0; round <= k; round++) {
            long[] next = cost.clone();
            for (int[] f : flights) {
                if (cost[f[0]] + f[2] < next[f[1]]) next[f[1]] = cost[f[0]] + f[2];
            }
            cost = next;
        }
        return cost[dst] >= INF ? -1 : (int) cost[dst];
    }
}
