import java.util.*;

class Solution {
    public boolean solve(String s) {
        for (int p = 0; p + 1 < s.length(); p += 3) {
            if (s.charAt(p) != s.charAt(p + 1)) continue;
            String rest = s.substring(0, p) + s.substring(p + 2);
            if (rest.length() % 3 != 0) continue;
            boolean ok = true;
            for (int q = 0; q < rest.length(); q += 3) {
                if (rest.charAt(q) != rest.charAt(q + 1) || rest.charAt(q) != rest.charAt(q + 2)) {
                    ok = false;
                    break;
                }
            }
            if (ok) return true;
        }
        return false;
    }
}
