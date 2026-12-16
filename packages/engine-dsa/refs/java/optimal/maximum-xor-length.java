import java.util.*;

class Solution {
    public int solve(String s) {
        int[] first = { 0, -1 };
        int p = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            p ^= s.charAt(r) - '0';
            if (first[p] == -1) first[p] = r + 1;
            if (first[1 - p] != -1) best = Math.max(best, r + 1 - first[1 - p]);
        }
        return best;
    }
}
