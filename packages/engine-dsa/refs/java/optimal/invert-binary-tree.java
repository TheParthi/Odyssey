import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        if (root == null) return null;
        TreeNode l = solve(root.left);
        root.left = solve(root.right);
        root.right = l;
        return root;
    }
}
