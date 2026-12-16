class Solution {
    public TreeNode solve(TreeNode tree, int val) {
        TreeNode node = tree;
        while (node != null && node.val != val) {
            node = val < node.val ? node.left : node.right;
        }
        return node;
    }
}
