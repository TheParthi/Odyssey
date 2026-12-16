class Solution {
    public int[] solve(TreeNode tree) {
        TreeNode lo = tree;
        while (lo.left != null) lo = lo.left;
        TreeNode hi = tree;
        while (hi.right != null) hi = hi.right;
        return new int[]{lo.val, hi.val};
    }
}
