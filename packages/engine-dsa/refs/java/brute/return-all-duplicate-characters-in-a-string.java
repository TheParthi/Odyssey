import java.util.*;

class Solution {
    public String solve(String s) {
        List<String> parts = new ArrayList<>();
        for (int i = 0; i < s.length(); i++) {
            if (s.indexOf(s.charAt(i)) == i) {
                int count = 0;
                for (int j = 0; j < s.length(); j++) {
                    if (s.charAt(j) == s.charAt(i)) count++;
                }
                if (count > 1) parts.add(s.charAt(i) + String.valueOf(count));
            }
        }
        Collections.sort(parts);
        return String.join(" ", parts);
    }
}
