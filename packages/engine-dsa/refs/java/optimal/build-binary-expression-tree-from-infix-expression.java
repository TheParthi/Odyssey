import java.util.*;

class Solution {
    private int prec(char c) { return c == '+' || c == '-' ? 1 : 2; }
    private void apply(Deque<TreeNode> nodes, Deque<Character> ops) {
        char op = ops.pop();
        TreeNode r = nodes.pop(), l = nodes.pop();
        TreeNode t = new TreeNode(String.valueOf(op));
        t.left = l; t.right = r;
        nodes.push(t);
    }
    public TreeNode solve(String s) {
        Deque<TreeNode> nodes = new ArrayDeque<>();
        Deque<Character> ops = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c >= '0' && c <= '9') nodes.push(new TreeNode(String.valueOf(c)));
            else if (c == '(') ops.push(c);
            else if (c == ')') { while (ops.peek() != '(') apply(nodes, ops); ops.pop(); }
            else {
                while (!ops.isEmpty() && ops.peek() != '(' && prec(ops.peek()) >= prec(c)) apply(nodes, ops);
                ops.push(c);
            }
        }
        while (!ops.isEmpty()) apply(nodes, ops);
        return nodes.peek();
    }
}
