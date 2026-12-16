import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        int best = 0;
        for (int mask = 0; mask < (1 << (n - 1)); mask++) {
            Set<Character> seen = new HashSet<>();
            seen.add(s.charAt(0));
            int pieces = 1;
            boolean ok = true;
            for (int i = 1; i < n; i++) {
                if (((mask >> (i - 1)) & 1) == 0) continue;
                if (seen.contains(s.charAt(i))) {
                    ok = false;
                    break;
                }
                seen.add(s.charAt(i));
                pieces++;
            }
            if (ok && pieces > best) best = pieces;
        }
        return best;
    }
}
