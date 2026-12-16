import java.util.*;

class Solution {
    private long sumOf(TreeNode node) {
        if (node == null) return 0;
        return node.val + sumOf(node.left) + sumOf(node.right);
    }

    private long sizeOf(TreeNode node) {
        if (node == null) return 0;
        return 1 + sizeOf(node.left) + sizeOf(node.right);
    }

    public double solve(TreeNode root) {
        double best = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            double avg = (double) sumOf(node) / sizeOf(node);
            if (avg > best) best = avg;
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return best;
    }
}
