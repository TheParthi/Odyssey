import java.util.*;

class Solution {
    public int[] solve(int[] prices, int[][] queries) {
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int k = queries[q][0];
            int m = queries[q][1];
            long[] loss = new long[prices.length];
            for (int i = 0; i < prices.length; i++) {
                int p = prices[i];
                loss[i] = p <= k ? p : 2L * k - p;
            }
            Arrays.sort(loss);
            long total = 0;
            for (int i = 0; i < m; i++) {
                total += loss[i];
            }
            out[q] = (int) total;
        }
        return out;
    }
}
