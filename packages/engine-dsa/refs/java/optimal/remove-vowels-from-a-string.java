import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if ("aeiou".indexOf(ch) < 0) out.append(ch);
        }
        return out.toString();
    }
}
