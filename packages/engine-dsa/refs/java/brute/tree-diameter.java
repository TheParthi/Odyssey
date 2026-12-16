import java.util.*;

class Solution {
    private int best = 0;

    private int height(TreeNode node) {
        if (node == null) return 0;
        return 1 + Math.max(height(node.left), height(node.right));
    }

    private void visit(TreeNode node) {
        if (node == null) return;
        best = Math.max(best, height(node.left) + height(node.right));
        visit(node.left);
        visit(node.right);
    }

    public int solve(TreeNode tree) {
        best = 0;
        visit(tree);
        return best;
    }
}
