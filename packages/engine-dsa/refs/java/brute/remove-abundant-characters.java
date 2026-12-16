import java.util.*;

class Solution {
    public String solve(String s, int k) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            int count = 0;
            for (int j = 0; j < s.length(); j++) if (s.charAt(j) == s.charAt(i)) count++;
            if (count < k) out.append(s.charAt(i));
        }
        return out.toString();
    }
}
