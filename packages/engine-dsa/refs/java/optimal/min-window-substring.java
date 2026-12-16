import java.util.*;

class Solution {
    public String solve(String s, String t) {
        Map<Character, Integer> need = new HashMap<>();
        for (char c : t.toCharArray()) need.merge(c, 1, Integer::sum);
        int missing = t.length(), left = 0, start = 0, len = Integer.MAX_VALUE;
        for (int right = 0; right < s.length(); right++) {
            char rc = s.charAt(right);
            if (need.getOrDefault(rc, 0) > 0) missing--;
            need.merge(rc, -1, Integer::sum);
            while (missing == 0) {
                if (right - left + 1 < len) {
                    start = left;
                    len = right - left + 1;
                }
                char lc = s.charAt(left);
                if (need.merge(lc, 1, Integer::sum) > 0) missing++;
                left++;
            }
        }
        return len == Integer.MAX_VALUE ? "" : s.substring(start, start + len);
    }
}