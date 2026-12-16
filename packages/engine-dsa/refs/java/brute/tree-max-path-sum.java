import java.util.*;

class Solution {
    private long best;

    private long down(TreeNode node) {
        if (node == null) return 0;
        return node.val + Math.max(0, Math.max(down(node.left), down(node.right)));
    }

    private void visit(TreeNode node) {
        if (node == null) return;
        long through = node.val + Math.max(0, down(node.left)) + Math.max(0, down(node.right));
        best = Math.max(best, through);
        visit(node.left);
        visit(node.right);
    }

    public int solve(TreeNode tree) {
        best = Long.MIN_VALUE;
        visit(tree);
        return (int) best;
    }
}
