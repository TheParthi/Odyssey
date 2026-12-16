import java.util.*;

class Solution {
    public int solve(String s, int k) {
        Map<Character, Integer> count = new HashMap<>();
        int left = 0, top = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            top = Math.max(top, count.merge(s.charAt(right), 1, Integer::sum));
            while (right - left + 1 - top > k) {
                count.merge(s.charAt(left), -1, Integer::sum);
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}