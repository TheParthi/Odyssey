import java.util.*;

class Solution {
    static int prec(char c) {
        if (c == '+' || c == '-') return 1;
        if (c == '*' || c == '/') return 2;
        return 0;
    }

    public String solve(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        StringBuilder out = new StringBuilder();
        for (int i = s.length() - 1; i >= 0; i--) {
            char ch = s.charAt(i);
            if (ch >= 'a' && ch <= 'z') {
                out.append(ch);
            } else if (ch == ')') {
                stack.push(ch);
            } else if (ch == '(') {
                while (stack.peek() != ')') out.append(stack.pop());
                stack.pop();
            } else {
                while (!stack.isEmpty() && prec(stack.peek()) > prec(ch)) out.append(stack.pop());
                stack.push(ch);
            }
        }
        while (!stack.isEmpty()) out.append(stack.pop());
        return out.reverse().toString();
    }
}
