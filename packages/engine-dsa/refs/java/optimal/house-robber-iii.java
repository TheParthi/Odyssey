import java.util.*;

class Solution {
    public int solve(TreeNode root) { int[] r = go(root); return Math.max(r[0], r[1]); }
    int[] go(TreeNode n) {
        if (n == null) return new int[] { 0, 0 };
        int[] l = go(n.left), r = go(n.right);
        return new int[] { n.val + l[1] + r[1], Math.max(l[0], l[1]) + Math.max(r[0], r[1]) };
    }
}
