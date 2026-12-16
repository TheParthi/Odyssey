import java.util.*;

class Solution {
    public String solve(String s, int k) {
        StringBuilder out = new StringBuilder();
        Map<Character, Integer> last = new HashMap<>();
        for (char c : s.toCharArray()) {
            Integer p = last.get(c);
            if (p != null && out.length() - p <= k) continue;
            last.put(c, out.length());
            out.append(c);
        }
        return out.toString();
    }
}
