import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            boolean dup = false;
            for (int j = 0; j < i; j++) if (s.charAt(j) == s.charAt(i)) { dup = true; break; }
            if (!dup) out.append(s.charAt(i));
        }
        return out.toString();
    }
}
