import java.util.*;

class Solution {
    public String solve(String s) {
        Deque<String> stack = new ArrayDeque<>();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= 'a' && ch <= 'z') {
                stack.push(String.valueOf(ch));
            } else {
                String right = stack.pop();
                String left = stack.pop();
                stack.push(ch + left + right);
            }
        }
        return stack.pop();
    }
}
