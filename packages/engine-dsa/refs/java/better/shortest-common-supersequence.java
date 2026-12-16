import java.util.*;

class Solution {
    private String x, y;
    private String[][] memo;

    private String scs(int i, int j) {
        if (i == 0 || j == 0) return x.substring(0, i) + y.substring(0, j);
        if (memo[i][j] != null) return memo[i][j];
        if (x.charAt(i - 1) == y.charAt(j - 1)) return memo[i][j] = scs(i - 1, j - 1) + x.charAt(i - 1);
        String a = scs(i - 1, j) + x.charAt(i - 1);
        String b = scs(i, j - 1) + y.charAt(j - 1);
        return memo[i][j] = a.length() <= b.length() ? a : b;
    }

    public String solve(String str1, String str2) {
        x = str1;
        y = str2;
        memo = new String[x.length() + 1][y.length() + 1];
        return scs(x.length(), y.length());
    }
}
