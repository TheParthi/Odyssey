import java.util.*;

class Solution {
    public int solve(String s) {
        int best = 0;
        for (int l = 0; l < s.length(); l++) {
            int x = 0;
            for (int r = l; r < s.length(); r++) {
                x ^= s.charAt(r) - '0';
                if (x == 1 && r - l + 1 > best) best = r - l + 1;
            }
        }
        return best;
    }
}
