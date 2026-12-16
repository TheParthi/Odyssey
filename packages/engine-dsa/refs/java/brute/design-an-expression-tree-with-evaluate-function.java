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
    private static boolean isOp(String s) {
        return s.equals("+") || s.equals("-") || s.equals("*") || s.equals("/");
    }

    public int solve(String[] postfix) {
        List<ExprNode> items = new ArrayList<>();
        for (String tok : postfix) items.add(new ExprNode(tok, null, null));
        while (items.size() > 1) {
            int i = 2;
            while (items.get(i).left != null || !isOp(items.get(i).val)) i++;
            items.get(i).left = items.get(i - 2);
            items.get(i).right = items.get(i - 1);
            items.remove(i - 1);
            items.remove(i - 2);
        }
        return (int) items.get(0).evaluate();
    }
}
