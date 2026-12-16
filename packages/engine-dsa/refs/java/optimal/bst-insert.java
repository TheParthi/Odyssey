class Solution {
    public TreeNode solve(TreeNode tree, int val) {
        TreeNode fresh = new TreeNode(val);
        if (tree == null) return fresh;
        TreeNode node = tree;
        while (true) {
            if (val < node.val) {
                if (node.left == null) { node.left = fresh; break; }
                node = node.left;
            } else {
                if (node.right == null) { node.right = fresh; break; }
                node = node.right;
            }
        }
        return tree;
    }
}
