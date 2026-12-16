import java.util.*;

class Solution {
    public int solve(String str1, String str2) {
        int m = str2.length();
        int[] row = new int[m + 1];
        int best = 0;
        for (int i = 1; i <= str1.length(); i++) {
            for (int j = m; j >= 1; j--) {
                row[j] = str1.charAt(i - 1) == str2.charAt(j - 1) ? row[j - 1] + 1 : 0;
                best = Math.max(best, row[j]);
            }
        }
        return best;
    }
}
