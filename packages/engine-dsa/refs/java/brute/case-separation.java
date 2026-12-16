import java.util.*;

class Solution {
    public int solve(String s) {
        int best = s.length();
        for (int k = 0; k <= s.length(); k++) {
            int cost = 0;
            for (int i = 0; i < s.length(); i++) {
                boolean small = s.charAt(i) >= 'a';
                if (i < k && small) cost++;
                else if (i >= k && !small) cost++;
            }
            best = Math.min(best, cost);
        }
        return best;
    }
}
