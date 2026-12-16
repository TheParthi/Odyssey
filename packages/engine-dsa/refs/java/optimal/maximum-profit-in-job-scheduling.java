import java.util.*;

class Solution {
    public int solve(int[] startTime, int[] endTime, int[] profit) {
        int m = startTime.length;
        Integer[] order = new Integer[m];
        for (int i = 0; i < m; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(endTime[a], endTime[b]));
        long[] dp = new long[m + 1];
        for (int i = 1; i <= m; i++) {
            int job = order[i - 1], lo = 0, hi = i - 1;
            while (lo < hi) {
                int mid = (lo + hi + 1) / 2;
                if (endTime[order[mid - 1]] <= startTime[job]) lo = mid; else hi = mid - 1;
            }
            dp[i] = Math.max(dp[i - 1], dp[lo] + profit[job]);
        }
        return (int) dp[m];
    }
}
