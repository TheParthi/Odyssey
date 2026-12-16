import java.util.*;

class Solution {
    public int solve(String s) {
        Map<Character, Integer> count = new HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            count.merge(s.charAt(right), 1, Integer::sum);
            while (count.size() > 2) {
                char c = s.charAt(left);
                if (count.merge(c, -1, Integer::sum) == 0) count.remove(c);
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
