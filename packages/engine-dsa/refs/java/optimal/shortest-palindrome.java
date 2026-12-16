import java.util.*;

class Solution {
    public String solve(String s) {
        String t = s + "#" + new StringBuilder(s).reverse();
        int[] lps = new int[t.length()];
        int len = 0;
        for (int i = 1; i < t.length(); ) {
            if (t.charAt(i) == t.charAt(len)) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                i++;
            }
        }
        int keep = lps[t.length() - 1];
        return new StringBuilder(s.substring(keep)).reverse() + s;
    }
}
