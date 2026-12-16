import java.util.*;

class Solution {
    int cams = 0;
    public int solve(TreeNode root) { return go(root) == 0 ? cams + 1 : cams; }
    int go(TreeNode n) {
        if (n == null) return 2;
        int l = go(n.left), r = go(n.right);
        if (l == 0 || r == 0) { cams++; return 1; }
        return (l == 1 || r == 1) ? 2 : 0;
    }
}
