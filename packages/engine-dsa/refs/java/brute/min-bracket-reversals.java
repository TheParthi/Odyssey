import java.util.*;

class Solution {
    public int solve(String s) {
        if (s.length() % 2 == 1) return -1;
        Deque<Character> stack = new ArrayDeque<>();
        for (char ch : s.toCharArray()) {
            if (ch == ')' && !stack.isEmpty() && stack.peek() == '(') stack.pop();
            else stack.push(ch);
        }
        int open = 0, close = 0;
        for (char ch : stack) {
            if (ch == '(') open++;
            else close++;
        }
        return (open + 1) / 2 + (close + 1) / 2;
    }
}
