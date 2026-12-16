import java.util.*;

class Solution {
    public String solve(String str1, String str2) {
        int m = str1.length(), n = str2.length();
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 0; i <= m; i++) dp[i][0] = i;
        for (int j = 0; j <= n; j++) dp[0][j] = j;
        for (int i = 1; i <= m; i++) {
            for (int j = 1; j <= n; j++) {
                if (str1.charAt(i - 1) == str2.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1] + 1;
                else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1]);
            }
        }
        int i = m, j = n;
        StringBuilder out = new StringBuilder();
        while (i > 0 && j > 0) {
            if (str1.charAt(i - 1) == str2.charAt(j - 1)) {
                out.append(str1.charAt(i - 1));
                i--;
                j--;
            } else if (dp[i - 1][j] <= dp[i][j - 1]) {
                out.append(str1.charAt(i - 1));
                i--;
            } else {
                out.append(str2.charAt(j - 1));
                j--;
            }
        }
        return str1.substring(0, i) + str2.substring(0, j) + out.reverse();
    }
}
