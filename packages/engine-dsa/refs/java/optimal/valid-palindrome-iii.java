class Solution {
    public boolean solve(String s, int k) {
        int n = s.length();
        int[] dp = new int[n];
        for (int i = n - 2; i >= 0; i--) {
            int diag = 0;
            for (int j = i + 1; j < n; j++) {
                int keep = dp[j];
                if (s.charAt(i) == s.charAt(j)) dp[j] = diag; else dp[j] = 1 + Math.min(dp[j], dp[j - 1]);
                diag = keep;
            }
        }
        return dp[n - 1] <= k;
    }
}
