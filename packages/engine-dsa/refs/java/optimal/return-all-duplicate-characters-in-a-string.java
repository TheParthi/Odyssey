import java.util.*;

class Solution {
    public String solve(String s) {
        int[] count = new int[26];
        for (int i = 0; i < s.length(); i++) count[s.charAt(i) - 'a']++;
        StringBuilder out = new StringBuilder();
        for (int c = 0; c < 26; c++) {
            if (count[c] > 1) {
                if (out.length() > 0) out.append(' ');
                out.append((char) ('a' + c)).append(count[c]);
            }
        }
        return out.toString();
    }
}
