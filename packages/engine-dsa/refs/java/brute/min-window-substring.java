import java.util.*;

class Solution {
    public String solve(String s, String t) {
        String best = "";
        for (int i = 0; i < s.length(); i++) {
            Map<Character, Integer> need = new HashMap<>();
            for (char c : t.toCharArray()) need.merge(c, 1, Integer::sum);
            int missing = t.length();
            for (int j = i; j < s.length(); j++) {
                char c = s.charAt(j);
                int have = need.getOrDefault(c, 0);
                if (have > 0) missing--;
                need.put(c, have - 1);
                if (missing == 0) {
                    if (best.isEmpty() || j - i + 1 < best.length()) best = s.substring(i, j + 1);
                    break;
                }
            }
        }
        return best;
    }
}
