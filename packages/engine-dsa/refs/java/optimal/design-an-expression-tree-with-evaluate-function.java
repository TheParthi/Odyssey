import java.util.*;

class ExprNode {
    String val;
    ExprNode left, right;

    ExprNode(String val, ExprNode left, ExprNode right) { this.val = val; this.left = left; this.right = right; }

    long evaluate() {
        if (left == null) return Long.parseLong(val);
        long x = left.evaluate(), y = right.evaluate();
        switch (val) {
            case "+": return x + y;
            case "-": return x - y;
            case "*": return x * y;
            default: return x / y;
        }
    }
}

class Solution {
    public int solve(String[] postfix) {
        Deque<ExprNode> stack = new ArrayDeque<>();
        for (String tok : postfix) {
            if (tok.length() == 1 && "+-*/".contains(tok)) {
                ExprNode right = stack.pop();
                ExprNode left = stack.pop();
                stack.push(new ExprNode(tok, left, right));
            } else {
                stack.push(new ExprNode(tok, null, null));
            }
        }
        return (int) stack.peek().evaluate();
    }
}
