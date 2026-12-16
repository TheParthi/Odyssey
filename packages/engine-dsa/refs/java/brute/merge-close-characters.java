import java.util.*;

class Solution {
    public String solve(String s, int k) {
        String t = s;
        boolean merged = true;
        while (merged) {
            merged = false;
            for (int i = 0; i < t.length() && !merged; i++) {
                for (int j = i + 1; j <= i + k && j < t.length() && !merged; j++) {
                    if (t.charAt(i) == t.charAt(j)) {
                        t = t.substring(0, j) + t.substring(j + 1);
                        merged = true;
                    }
                }
            }
        }
        return t;
    }
}
