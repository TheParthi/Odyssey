import java.util.*;

class Solution {
    public String solve(String s) {
        Map<Character, Integer> freq = new HashMap<>();
        for (char c : s.toCharArray()) freq.merge(c, 1, Integer::sum);
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) {
            if (freq.get(c) == 1) {
                if (sb.length() > 0) sb.append(',');
                sb.append(c);
            }
        }
        return sb.toString();
    }
}
