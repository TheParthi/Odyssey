import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length;
        int[] sorted = Arrays.stream(prices).distinct().sorted().toArray();
        int m = sorted.length;
        int[] left = new int[m + 1], right = new int[m + 1], bestLeft = new int[n];
        int best = -1;
        for (int i = 0; i < n; i++) {
            int r = Arrays.binarySearch(sorted, prices[i]) + 1, top = 0;
            for (int k = r - 1; k > 0; k -= k & -k) top = Math.max(top, left[k]);
            bestLeft[i] = top;
            for (int k = r; k <= m; k += k & -k) left[k] = Math.max(left[k], profits[i]);
        }
        for (int i = n - 1; i >= 0; i--) {
            int r = m + 1 - (Arrays.binarySearch(sorted, prices[i]) + 1), top = 0;
            for (int k = r - 1; k > 0; k -= k & -k) top = Math.max(top, right[k]);
            if (bestLeft[i] > 0 && top > 0) best = Math.max(best, bestLeft[i] + profits[i] + top);
            for (int k = r; k <= m; k += k & -k) right[k] = Math.max(right[k], profits[i]);
        }
        return best;
    }
}
