import java.util.*;

class Solution {
    public boolean solve(String str, String pat) {
        int n = pat.length();
        boolean[] prev = new boolean[n + 1];
        prev[0] = true;
        for (int j = 1; j <= n; j++) prev[j] = prev[j - 1] && pat.charAt(j - 1) == '*';
        for (int i = 1; i <= str.length(); i++) {
            boolean[] cur = new boolean[n + 1];
            for (int j = 1; j <= n; j++) {
                char p = pat.charAt(j - 1);
                if (p == '*') cur[j] = cur[j - 1] || prev[j];
                else if (p == '?' || p == str.charAt(i - 1)) cur[j] = prev[j - 1];
            }
            prev = cur;
        }
        return prev[n];
    }
}
