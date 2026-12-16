import java.util.*;

class Solution {
    public int solve(int k, String s) {
        String pattern = "RGB";
        int best = k;
        for (int i = 0; i + k <= s.length(); i++)
            for (int shift = 0; shift < 3; shift++) {
                int changes = 0;
                for (int j = 0; j < k; j++) if (s.charAt(i + j) != pattern.charAt((shift + j) % 3)) changes++;
                best = Math.min(best, changes);
            }
        return best;
    }
}
