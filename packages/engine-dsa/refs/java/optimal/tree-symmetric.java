import java.util.*;

class Solution {
    static boolean pair(TreeNode a, TreeNode b) {
        if (a == null || b == null) return a == b;
        if (a.val != b.val) return false;
        return pair(a.left, b.right) && pair(a.right, b.left);
    }

    public boolean solve(TreeNode tree) {
        return tree == null || pair(tree.left, tree.right);
    }
}
