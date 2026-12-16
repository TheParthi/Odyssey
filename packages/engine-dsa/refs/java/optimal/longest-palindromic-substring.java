import java.util.*;

class Solution {
    public String solve(String s) {
        int start = 0, len = 1, n = s.length();
        for (int c = 0; c < 2 * n - 1; c++) {
            int lo = c / 2, hi = lo + c % 2;
            while (lo >= 0 && hi < n && s.charAt(lo) == s.charAt(hi)) { lo--; hi++; }
            if (hi - lo - 1 > len) { start = lo + 1; len = hi - lo - 1; }
        }
        return s.substring(start, Math.min(n, start + len));
    }
}
