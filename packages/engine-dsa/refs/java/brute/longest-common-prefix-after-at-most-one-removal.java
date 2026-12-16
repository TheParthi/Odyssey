import java.util.*;

class Solution {
    public int solve(String s, String t) {
        int best = 0;
        for (int k = -1; k < s.length(); k++) {
            String r = k < 0 ? s : s.substring(0, k) + s.substring(k + 1);
            int p = 0;
            while (p < r.length() && p < t.length() && r.charAt(p) == t.charAt(p)) p++;
            best = Math.max(best, p);
        }
        return best;
    }
}
