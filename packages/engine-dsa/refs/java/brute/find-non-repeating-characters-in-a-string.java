import java.util.*;

class Solution {
    public String solve(String s) {
        List<String> out = new ArrayList<>();
        for (int i = 0; i < s.length(); i++) {
            int count = 0;
            for (int j = 0; j < s.length(); j++) {
                if (s.charAt(j) == s.charAt(i)) {
                    count++;
                }
            }
            if (count == 1) {
                out.add(String.valueOf(s.charAt(i)));
            }
        }
        return String.join(",", out);
    }
}
