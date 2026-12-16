import java.util.*;

class Solution {
    public int solve(String s, int k) {
        int best = 0;
        for (int i = 0; i < s.length(); i++) {
            Map<Character, Integer> count = new HashMap<>();
            int top = 0;
            for (int j = i; j < s.length(); j++) {
                int c = count.merge(s.charAt(j), 1, Integer::sum);
                top = Math.max(top, c);
                if (j - i + 1 - top > k) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
