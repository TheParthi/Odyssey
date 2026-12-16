import java.util.*;

class Solution {
    static int prec(char c) {
        if (c == '+' || c == '-') return 1;
        if (c == '*' || c == '/') return 2;
        if (c == '^') return 3;
        return 0;
    }

    public String solve(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        StringBuilder out = new StringBuilder();
        for (char ch : s.toCharArray()) {
            if (ch >= 'a' && ch <= 'z') {
                out.append(ch);
            } else if (ch == '(') {
                stack.push(ch);
            } else if (ch == ')') {
                while (stack.peek() != '(') out.append(stack.pop());
                stack.pop();
            } else {
                while (!stack.isEmpty()) {
                    char top = stack.peek();
                    boolean popsFirst = prec(top) > prec(ch) || (prec(top) == prec(ch) && ch != '^');
                    if (!popsFirst) break;
                    out.append(stack.pop());
                }
                stack.push(ch);
            }
        }
        while (!stack.isEmpty()) out.append(stack.pop());
        return out.toString();
    }
}
