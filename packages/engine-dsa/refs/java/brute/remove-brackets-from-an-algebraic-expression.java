import java.util.*;

class Solution {
    public String solve(String expr) {
        String s = expr;
        int close = s.indexOf(')');
        while (close != -1) {
            int open = s.lastIndexOf('(', close);
            String inner = s.substring(open + 1, close);
            if (open > 0 && s.charAt(open - 1) == '-') {
                StringBuilder flipped = new StringBuilder();
                for (char ch : inner.toCharArray()) {
                    flipped.append(ch == '+' ? '-' : ch == '-' ? '+' : ch);
                }
                inner = flipped.toString();
            }
            s = s.substring(0, open) + inner + s.substring(close + 1);
            close = s.indexOf(')');
        }
        return s;
    }
}
