import java.util.*;

class Solution {
    public int solve(int[][] contracts) {
        int[][] jobs = contracts.clone();
        Arrays.sort(jobs, (p, q) -> Integer.compare(p[1], q[1]));
        long[] dp = new long[jobs.length + 1];
        for (int k = 0; k < jobs.length; k++) {
            int lo = 0, hi = k;
            while (lo < hi) {
                int mid = (lo + hi + 1) / 2;
                if (jobs[mid - 1][1] < jobs[k][0]) lo = mid; else hi = mid - 1;
            }
            dp[k + 1] = Math.max(dp[k], dp[lo] + jobs[k][2]);
        }
        return (int) dp[jobs.length];
    }
}
