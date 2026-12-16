class Solution {
    private boolean ok(TreeNode node, long lo, long hi) {
        if (node == null) return true;
        if (node.val <= lo || node.val >= hi) return false;
        return ok(node.left, lo, node.val) && ok(node.right, node.val, hi);
    }

    public boolean solve(TreeNode tree) {
        return ok(tree, Long.MIN_VALUE, Long.MAX_VALUE);
    }
}
