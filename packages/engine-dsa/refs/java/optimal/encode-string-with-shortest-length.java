class Solution {
    private boolean better(String c, String best) {
        return c.length() < best.length() || (c.length() == best.length() && c.compareTo(best) < 0);
    }

    public String solve(String s) {
        int n = s.length();
        if (n == 0) return "";
        String[][] dp = new String[n][n];
        for (int len = 1; len <= n; len++)
            for (int i = 0; i + len <= n; i++) {
                int j = i + len - 1;
                String t = s.substring(i, j + 1), best = t;
                for (int k = i; k < j; k++) { String c = dp[i][k] + dp[k + 1][j]; if (better(c, best)) best = c; }
                for (int p = 1; p * 2 <= len; p++) {
                    if (len % p == 0 && t.equals(t.substring(0, p).repeat(len / p))) {
                        String c = (len / p) + "[" + dp[i][i + p - 1] + "]";
                        if (c.length() < len && better(c, best)) best = c;
                    }
                }
                dp[i][j] = best;
            }
        return dp[0][n - 1];
    }
}
