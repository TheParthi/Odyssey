class Solution {
    private TreeNode prev, first, middle, last;

    private void walk(TreeNode node) {
        if (node == null) return;
        walk(node.left);
        if (prev != null && prev.val > node.val) {
            if (first == null) {
                first = prev;
                middle = node;
            } else {
                last = node;
            }
        }
        prev = node;
        walk(node.right);
    }

    public TreeNode solve(TreeNode tree) {
        walk(tree);
        TreeNode second = last == null ? middle : last;
        int t = first.val;
        first.val = second.val;
        second.val = t;
        return tree;
    }
}
