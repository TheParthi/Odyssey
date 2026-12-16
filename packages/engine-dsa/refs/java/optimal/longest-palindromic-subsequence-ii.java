class Solution {
    public int solve(String s) {
        int n = s.length();
        if (n == 0) return 0;
        StringBuilder letters = new StringBuilder();
        for (char ch : s.toCharArray()) if (letters.indexOf(String.valueOf(ch)) < 0) letters.append(ch);
        int none = letters.length();
        int[][][] dp = new int[n + 1][n + 1][none + 1];
        for (int i = n - 1; i >= 0; i--)
            for (int j = i + 1; j < n; j++) {
                int code = letters.indexOf(String.valueOf(s.charAt(i)));
                for (int c = 0; c <= none; c++) {
                    if (s.charAt(i) == s.charAt(j) && code != c) dp[i][j][c] = 2 + dp[i + 1][j - 1][code];
                    else dp[i][j][c] = Math.max(dp[i + 1][j][c], dp[i][j - 1][c]);
                }
            }
        return dp[0][n - 1][none];
    }
}
