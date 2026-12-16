import java.util.*;

class Solution {
    public int solve(String[] tokens) {
        Deque<Integer> stack = new ArrayDeque<>();
        for (String tok : tokens) {
            if (tok.equals("+") || tok.equals("-") || tok.equals("*") || tok.equals("/")) {
                int b = stack.pop(), a = stack.pop();
                switch (tok) {
                    case "+": stack.push(a + b); break;
                    case "-": stack.push(a - b); break;
                    case "*": stack.push(a * b); break;
                    default: stack.push(a / b);
                }
            } else {
                stack.push(Integer.parseInt(tok));
            }
        }
        return stack.peek();
    }
}
