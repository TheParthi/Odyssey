import java.util.*;

class Solution {
    public String solve(String s) {
        String small = "abcdefghijklmnopqrstuvwxyz";
        String big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            int a = small.indexOf(c), b = big.indexOf(c);
            if (a >= 0) out.append(big.charAt(a));
            else if (b >= 0) out.append(small.charAt(b));
            else out.append(c);
        }
        return out.toString();
    }
}
