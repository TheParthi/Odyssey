class Solution {
    public int solve(TreeNode p, TreeNode q) {
        for (TreeNode b = q; b != null; b = b.parent) {
            for (TreeNode a = p; a != null; a = a.parent) {
                if (a == b) return a.val;
            }
        }
        return -1;
    }
}
