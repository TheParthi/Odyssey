import java.util.*;

class Solution {
    private String s, p;
    private Boolean[][] memo;

    private boolean match(int i, int j) {
        if (j == 0) return i == 0;
        if (memo[i][j] != null) return memo[i][j];
        boolean ok = false;
        if (p.charAt(j - 1) == '*') ok = match(i, j - 1) || (i > 0 && match(i - 1, j));
        else if (i > 0 && (p.charAt(j - 1) == '?' || p.charAt(j - 1) == s.charAt(i - 1))) ok = match(i - 1, j - 1);
        memo[i][j] = ok;
        return ok;
    }

    public boolean solve(String str, String pat) {
        s = str;
        p = pat;
        memo = new Boolean[s.length() + 1][p.length() + 1];
        return match(s.length(), p.length());
    }
}
