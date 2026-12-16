import java.util.*;

class Solution {
    private static int rank(char c) { return c == '+' || c == '-' ? 1 : 2; }

    private static void reduce(Deque<Long> nums, Deque<Character> ops) {
        long b = nums.pop(), a = nums.pop();
        char op = ops.pop();
        nums.push(op == '+' ? a + b : op == '-' ? a - b : op == '*' ? a * b : a / b);
    }

    public int solve(String s) {
        Deque<Long> nums = new ArrayDeque<>();
        Deque<Character> ops = new ArrayDeque<>();
        int i = 0, n = s.length();
        while (i < n) {
            char ch = s.charAt(i);
            if (Character.isDigit(ch)) {
                long v = 0;
                while (i < n && Character.isDigit(s.charAt(i))) v = v * 10 + (s.charAt(i++) - '0');
                nums.push(v);
                continue;
            }
            if (ch == '(') ops.push(ch);
            else if (ch == ')') {
                while (ops.peek() != '(') reduce(nums, ops);
                ops.pop();
            } else if (ch == '+' || ch == '-' || ch == '*' || ch == '/') {
                while (!ops.isEmpty() && ops.peek() != '(' && rank(ops.peek()) >= rank(ch)) reduce(nums, ops);
                ops.push(ch);
            }
            i++;
        }
        while (!ops.isEmpty()) reduce(nums, ops);
        return (int) (long) nums.peek();
    }
}
