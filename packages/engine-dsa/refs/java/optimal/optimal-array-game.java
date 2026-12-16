import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int n = arr.length;
        long[] dp = new long[n];
        for (int i = 0; i < n; i++) dp[i] = arr[i];
        for (int len = 2; len <= n; len++)
            for (int i = 0; i + len - 1 < n; i++) {
                int j = i + len - 1;
                dp[i] = Math.max(arr[i] - dp[i + 1], arr[j] - dp[i]);
            }
        return (int) dp[0];
    }
}
