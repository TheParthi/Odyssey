import java.util.*;

class Solution {
    public int solve(int[][] beacons) {
        int[][] b = beacons.clone();
        Arrays.sort(b, (p, q) -> Integer.compare(p[0], q[0]));
        int n = b.length;
        int[] dp = new int[n];
        int best = n;
        for (int i = 0; i < n; i++) {
            int reach = b[i][0] - b[i][1];
            int lo = 0, hi = i - 1, j = -1;
            while (lo <= hi) {
                int mid = (lo + hi) >> 1;
                if (b[mid][0] < reach) { j = mid; lo = mid + 1; } else hi = mid - 1;
            }
            dp[i] = j >= 0 ? dp[j] + (i - j - 1) : i;
            best = Math.min(best, dp[i] + (n - 1 - i));
        }
        return best;
    }
}
