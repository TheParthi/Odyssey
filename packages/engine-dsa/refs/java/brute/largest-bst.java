import java.util.*;

class Solution {
    private int best = 0;

    private boolean isBst(TreeNode node, long lo, long hi) {
        if (node == null) return true;
        if (node.val <= lo || node.val >= hi) return false;
        return isBst(node.left, lo, node.val) && isBst(node.right, node.val, hi);
    }

    private int size(TreeNode node) {
        return node == null ? 0 : 1 + size(node.left) + size(node.right);
    }

    private void visit(TreeNode node) {
        if (node == null) return;
        if (isBst(node, Long.MIN_VALUE, Long.MAX_VALUE)) best = Math.max(best, size(node));
        visit(node.left);
        visit(node.right);
    }

    public int solve(TreeNode tree) {
        best = 0;
        visit(tree);
        return best;
    }
}
