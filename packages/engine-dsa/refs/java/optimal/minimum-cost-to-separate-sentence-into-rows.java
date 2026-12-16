import java.util.*;

class Solution {
    public int solve(String sentence, int k) {
        String[] words = sentence.split(" ", -1);
        int n = words.length;
        long INF = Long.MAX_VALUE / 4;
        long[] dp = new long[n];
        Arrays.fill(dp, INF);
        for (int i = n - 1; i >= 0; i--) {
            long len = -1;
            for (int j = i; j < n; j++) {
                len += words[j].length() + 1;
                if (len > k) break;
                if (j == n - 1) dp[i] = 0;
                else dp[i] = Math.min(dp[i], (k - len) * (k - len) + dp[j + 1]);
            }
        }
        return (int) dp[0];
    }
}
