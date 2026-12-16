import java.util.*;

class Solution {
    public int solve(int[] arr, int k) {
        int n = arr.length;
        int[] dp = new int[n + 1];
        for (int i = n - 1; i >= 0; i--) {
            int big = 0;
            for (int j = i; j < Math.min(n, i + k); j++) {
                big = Math.max(big, arr[j]);
                dp[i] = Math.max(dp[i], big * (j - i + 1) + dp[j + 1]);
            }
        }
        return dp[0];
    }
}
