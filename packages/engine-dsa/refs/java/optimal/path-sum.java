import java.util.*;

class Solution {
    public boolean solve(TreeNode root, int targetSum) {
        if (root == null) return false;
        if (root.left == null && root.right == null) return root.val == targetSum;
        return solve(root.left, targetSum - root.val) || solve(root.right, targetSum - root.val);
    }
}
