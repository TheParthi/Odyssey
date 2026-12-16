import java.util.*;

class Solution {
    private boolean isPal(String s, int a, int b) {
        while (a < b) {
            if (s.charAt(a++) != s.charAt(b--)) return false;
        }
        return true;
    }

    public int solve(String s) {
        int n = s.length();
        int[] dp = new int[n + 1];
        for (int i = n - 1; i >= 0; i--) {
            int best = Integer.MAX_VALUE;
            for (int j = i; j < n; j++) {
                if (isPal(s, i, j)) best = Math.min(best, 1 + dp[j + 1]);
            }
            dp[i] = best;
        }
        return dp[0] - 1;
    }
}
