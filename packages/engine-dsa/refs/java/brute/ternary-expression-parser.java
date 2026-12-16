import java.util.*;

class Solution {
    public String solve(String expression) {
        String s = expression;
        while (s.length() > 1) {
            int q = s.lastIndexOf('?');
            char pick = s.charAt(q - 1) == 'T' ? s.charAt(q + 1) : s.charAt(q + 3);
            s = s.substring(0, q - 1) + pick + s.substring(q + 4);
        }
        return s;
    }
}
