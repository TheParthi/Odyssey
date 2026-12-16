import java.util.*;

class Solution {
    public String solve(String s) {
        Deque<String> stack = new ArrayDeque<>();
        for (int i = s.length() - 1; i >= 0; i--) {
            char ch = s.charAt(i);
            if (ch >= 'a' && ch <= 'z') {
                stack.push(String.valueOf(ch));
            } else {
                String left = stack.pop();
                String right = stack.pop();
                stack.push("(" + left + ch + right + ")");
            }
        }
        return stack.pop();
    }
}
