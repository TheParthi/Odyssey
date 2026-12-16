import java.util.*;

class Solution {
    public String solve(String s) {
        String small = "abcdefghijklmnopqrstuvwxyz";
        String big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char next = s.charAt(i);
            for (int k = 0; k < 26; k++) {
                if (small.charAt(k) == s.charAt(i)) {
                    next = small.charAt((k + 1) % 26);
                    break;
                }
                if (big.charAt(k) == s.charAt(i)) {
                    next = big.charAt((k + 1) % 26);
                    break;
                }
            }
            out.append(next);
        }
        return out.toString();
    }
}
