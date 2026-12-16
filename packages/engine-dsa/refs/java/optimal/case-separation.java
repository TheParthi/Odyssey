import java.util.*;

class Solution {
    public int solve(String s) {
        int cost = 0;
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) < 'a') cost++;
        int best = cost;
        for (int i = 0; i < s.length(); i++) {
            cost += s.charAt(i) >= 'a' ? 1 : -1;
            best = Math.min(best, cost);
        }
        return best;
    }
}
