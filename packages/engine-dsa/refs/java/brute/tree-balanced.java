import java.util.*;

class Solution {
    private int height(TreeNode node) {
        if (node == null) return 0;
        return 1 + Math.max(height(node.left), height(node.right));
    }

    private boolean balanced(TreeNode node) {
        if (node == null) return true;
        if (Math.abs(height(node.left) - height(node.right)) > 1) return false;
        return balanced(node.left) && balanced(node.right);
    }

    public boolean solve(TreeNode tree) {
        return balanced(tree);
    }
}
