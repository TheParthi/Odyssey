import java.util.*;

class Solution {
    public int solve(String initial, String target) {
        int m = initial.length(), n = target.length();
        int best = 0;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                int len = 0;
                while (i + len < m && j + len < n && initial.charAt(i + len) == target.charAt(j + len)) len++;
                if (len > best) best = len;
            }
        return m + n - 2 * best;
    }
}
