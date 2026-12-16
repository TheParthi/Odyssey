import java.util.*;
import java.util.function.IntPredicate;

class Solution {
    private boolean all(TreeNode node, IntPredicate test) {
        if (node == null) return true;
        return test.test(node.val) && all(node.left, test) && all(node.right, test);
    }

    private boolean check(TreeNode node) {
        if (node == null) return true;
        final int v0 = node.val;
        if (!all(node.left, v -> v < v0)) return false;
        if (!all(node.right, v -> v > v0)) return false;
        return check(node.left) && check(node.right);
    }

    public boolean solve(TreeNode tree) {
        return check(tree);
    }
}
