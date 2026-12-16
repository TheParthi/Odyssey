import java.util.*;

class Solution {
    public int solve(String expression) {
        Deque<String> ops = new ArrayDeque<>();
        Deque<Integer> vals = new ArrayDeque<>();
        int i = 0, n = expression.length();
        while (i < n) {
            char c = expression.charAt(i);
            if (c >= 'a' && c <= 'z') { ops.push(expression.substring(i, i + 3)); i += 4; }
            else if (c == ',') i++;
            else if (c == ')') {
                int b = vals.pop(), a = vals.pop();
                String op = ops.pop();
                vals.push(op.equals("add") ? a + b : op.equals("sub") ? a - b : op.equals("mul") ? a * b : a / b);
                i++;
            } else {
                int j = i + 1;
                while (j < n && Character.isDigit(expression.charAt(j))) j++;
                vals.push(Integer.parseInt(expression.substring(i, j)));
                i = j;
            }
        }
        return vals.peek();
    }
}
