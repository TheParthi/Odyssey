import java.util.*;

class Solution {
    static int check(TreeNode node) {
        if (node == null) return 0;
        int lh = check(node.left);
        if (lh == -1) return -1;
        int rh = check(node.right);
        if (rh == -1) return -1;
        if (Math.abs(lh - rh) > 1) return -1;
        return 1 + Math.max(lh, rh);
    }

    public boolean solve(TreeNode tree) {
        return check(tree) != -1;
    }
}
