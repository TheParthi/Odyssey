import java.util.*;

class Solution {
    public int solve(String str1, String str2) {
        int n = str2.length();
        int[] prev = new int[n + 1];
        for (int j = 0; j <= n; j++) prev[j] = j;
        for (int i = 1; i <= str1.length(); i++) {
            int[] cur = new int[n + 1];
            cur[0] = i;
            for (int j = 1; j <= n; j++) {
                if (str1.charAt(i - 1) == str2.charAt(j - 1)) cur[j] = prev[j - 1];
                else cur[j] = 1 + Math.min(prev[j], cur[j - 1]);
            }
            prev = cur;
        }
        return prev[n];
    }
}
