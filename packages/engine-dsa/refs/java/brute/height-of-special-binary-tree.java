import java.util.*;

class Solution {
    private Set<TreeNode> leaves;
    private int height = 0;

    private void walk(TreeNode node, int depth) {
        height = Math.max(height, depth);
        if (leaves.contains(node)) return;
        if (node.left != null) walk(node.left, depth + 1);
        if (node.right != null) walk(node.right, depth + 1);
    }

    public int solve(TreeNode root) {
        leaves = Collections.newSetFromMap(new IdentityHashMap<>());
        Set<TreeNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (!seen.add(node)) continue;
            if (node.left != null && node.right != null && node.left.right == node && node.right.left == node) leaves.add(node);
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        walk(root, 0);
        return height;
    }
}
