class Solution {
    private int[] preorder;
    private int i = 0;

    private TreeNode build(long bound) {
        if (i == preorder.length || preorder[i] > bound) return null;
        TreeNode node = new TreeNode(preorder[i++]);
        node.left = build(node.val);
        node.right = build(bound);
        return node;
    }

    public TreeNode solve(int[] preorder) {
        this.preorder = preorder;
        return build(Long.MAX_VALUE);
    }
}
