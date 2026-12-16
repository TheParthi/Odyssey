import java.util.*;

class Solution {
    int best = 0;
    boolean isBst(TreeNode node, long lo, long hi) {
        if (node == null) return true;
        if (node.val <= lo || node.val >= hi) return false;
        return isBst(node.left, lo, node.val) && isBst(node.right, node.val, hi);
    }
    int total(TreeNode node) {
        if (node == null) return 0;
        return node.val + total(node.left) + total(node.right);
    }
    void visit(TreeNode node) {
        if (node == null) return;
        if (isBst(node, Long.MIN_VALUE, Long.MAX_VALUE)) best = Math.max(best, total(node));
        visit(node.left);
        visit(node.right);
    }
    public int solve(TreeNode root) {
        visit(root);
        return best;
    }
}
