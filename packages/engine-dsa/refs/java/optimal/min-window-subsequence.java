import java.util.*;

class Solution {
    public String solve(String s1, String s2) {
        String best = "";
        int i = 0, n = s1.length(), m = s2.length();
        while (i < n) {
            int p = 0;
            while (i < n && p < m) {
                if (s1.charAt(i) == s2.charAt(p)) p++;
                i++;
            }
            if (p < m) break;
            int end = i - 1, start = end;
            p = m - 1;
            while (p >= 0) {
                if (s1.charAt(start) == s2.charAt(p)) p--;
                start--;
            }
            start++;
            if (best.isEmpty() || end - start + 1 < best.length()) best = s1.substring(start, end + 1);
            i = start + 1;
        }
        return best;
    }
}