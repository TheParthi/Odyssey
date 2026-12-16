import java.util.*;

class Solution {
    public String solve(String s) {
        int bestStart = 0, bestLen = 0, start = 0;
        for (int i = 0; i <= s.length(); i++) {
            if (i == s.length() || s.charAt(i) == ' ') {
                int len = i - start;
                if (len > bestLen) { bestStart = start; bestLen = len; }
                start = i + 1;
            }
        }
        return s.substring(bestStart, bestStart + bestLen);
    }
}
