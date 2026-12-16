import java.util.*;

class Solution {
    public String solve(String expr) {
        Deque<Integer> signs = new ArrayDeque<>();
        signs.push(1);
        int sign = 1;
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < expr.length(); i++) {
            char ch = expr.charAt(i);
            if (ch == '+') sign = 1;
            else if (ch == '-') sign = -1;
            else if (ch == '(') { signs.push(signs.peek() * sign); sign = 1; }
            else if (ch == ')') signs.pop();
            else {
                int eff = signs.peek() * sign;
                if (out.length() > 0) out.append(eff == 1 ? '+' : '-');
                out.append(ch);
            }
        }
        return out.toString();
    }
}
