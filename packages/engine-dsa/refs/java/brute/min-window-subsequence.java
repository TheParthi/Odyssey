import java.util.*;

class Solution {
    public String solve(String s1, String s2) {
        String best = "";
        for (int i = 0; i < s1.length(); i++)
            for (int j = i; j < s1.length(); j++) {
                int p = 0;
                for (int x = i; x <= j && p < s2.length(); x++) if (s1.charAt(x) == s2.charAt(p)) p++;
                if (p == s2.length()) {
                    if (best.isEmpty() || j - i + 1 < best.length()) best = s1.substring(i, j + 1);
                    break;
                }
            }
        return best;
    }
}
