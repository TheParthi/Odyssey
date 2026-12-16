import java.util.*;

class Solution {
    public int solve(TreeNode p, TreeNode q) {
        TreeNode a = p, b = q;
        while (a != b) {
            a = a.parent == null ? q : a.parent;
            b = b.parent == null ? p : b.parent;
        }
        return a.val;
    }
}
