import java.util.*;

class Solution {
    public int solve(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        int best = 0;
        for (char ch : s.toCharArray()) {
            if (ch == '(') {
                stack.push(ch);
                best = Math.max(best, stack.size());
            } else if (ch == ')') stack.pop();
        }
        return best;
    }
}
