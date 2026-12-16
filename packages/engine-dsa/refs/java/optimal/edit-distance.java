import java.util.*;

class Solution {
    public int solve(String start, String target) {
        int n = target.length();
        int[] prev = new int[n + 1];
        for (int j = 0; j <= n; j++) prev[j] = j;
        for (int i = 1; i <= start.length(); i++) {
            int[] cur = new int[n + 1];
            cur[0] = i;
            for (int j = 1; j <= n; j++) {
                if (start.charAt(i - 1) == target.charAt(j - 1)) cur[j] = prev[j - 1];
                else cur[j] = 1 + Math.min(cur[j - 1], Math.min(prev[j], prev[j - 1]));
            }
            prev = cur;
        }
        return prev[n];
    }
}
