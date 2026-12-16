import java.util.*;

class Solution {
    public boolean solve(String s1, String s2) {
        int m = s1.length();
        Map<Character, Integer> need = new HashMap<>();
        for (char c : s1.toCharArray()) need.merge(c, 1, Integer::sum);
        int missing = m;
        for (int r = 0; r < s2.length(); r++) {
            char ch = s2.charAt(r);
            if (need.getOrDefault(ch, 0) > 0) missing--;
            need.merge(ch, -1, Integer::sum);
            if (r >= m) {
                char gone = s2.charAt(r - m);
                int v = need.merge(gone, 1, Integer::sum);
                if (v > 0) missing++;
            }
            if (missing == 0) return true;
        }
        return false;
    }
}
