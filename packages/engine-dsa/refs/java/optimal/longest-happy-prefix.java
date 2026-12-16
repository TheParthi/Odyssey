import java.util.*;

class Solution {
    public String solve(String s) {
        if (s.isEmpty()) return "";
        int[] lps = new int[s.length()];
        int len = 0;
        for (int i = 1; i < s.length(); ) {
            if (s.charAt(i) == s.charAt(len)) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                i++;
            }
        }
        return s.substring(0, lps[s.length() - 1]);
    }
}
