import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        boolean[][] pal = new boolean[n + 1][n + 1];
        boolean[][] almost = new boolean[n + 1][n + 1];
        for (int i = 0; i <= n; i++) { Arrays.fill(pal[i], true); Arrays.fill(almost[i], true); }
        int best = 0;
        for (int len = 2; len <= n; len++) {
            for (int i = 0; i + len <= n; i++) {
                int j = i + len - 1;
                boolean same = s.charAt(i) == s.charAt(j);
                pal[i][j] = same && pal[i + 1][j - 1];
                almost[i][j] = (same && almost[i + 1][j - 1]) || pal[i + 1][j] || pal[i][j - 1];
                if (almost[i][j]) best = len;
            }
        }
        return best;
    }
}
