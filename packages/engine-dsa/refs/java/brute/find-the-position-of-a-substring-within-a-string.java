import java.util.*;

class Solution {
    public int solve(String text, String pattern) {
        int n = text.length();
        int m = pattern.length();
        for (int start = 0; start + m <= n; start++) {
            int k = 0;
            while (k < m && text.charAt(start + k) == pattern.charAt(k)) {
                k++;
            }
            if (k == m) {
                return start;
            }
        }
        return -1;
    }
}
