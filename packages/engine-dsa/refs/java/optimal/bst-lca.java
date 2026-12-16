class Solution {
    public int solve(TreeNode tree, int p, int q) {
        TreeNode node = tree;
        while ((p < node.val && q < node.val) || (p > node.val && q > node.val)) {
            node = p < node.val ? node.left : node.right;
        }
        return node.val;
    }
}
