import java.util.*;

class Solution {
    private int total = 0;
    private void walk(TreeNode n) {
        if (n == null) return;
        walk(n.right);
        total += n.val;
        n.val = total;
        walk(n.left);
    }
    public TreeNode solve(TreeNode root) {
        walk(root);
        return root;
    }
}
