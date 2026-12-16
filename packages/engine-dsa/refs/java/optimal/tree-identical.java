import java.util.*;

class Solution {
    public boolean solve(TreeNode p, TreeNode q) {
        if (p == null || q == null) return p == q;
        if (p.val != q.val) return false;
        return solve(p.left, q.left) && solve(p.right, q.right);
    }
}
