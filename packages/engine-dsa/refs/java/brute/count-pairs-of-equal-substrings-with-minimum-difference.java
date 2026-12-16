import java.util.*;

class Solution {
    public int solve(String first, String second) {
        int best = Integer.MAX_VALUE;
        int count = 0;
        int n = first.length();
        int m = second.length();
        for (int i = 0; i < n; i++) {
            for (int x = 0; x < m; x++) {
                int len = 0;
                while (i + len < n && x + len < m && first.charAt(i + len) == second.charAt(x + len)) {
                    int diff = i + len - x;
                    if (diff < best) {
                        best = diff;
                        count = 1;
                    } else if (diff == best) {
                        count++;
                    }
                    len++;
                }
            }
        }
        return count;
    }
}
