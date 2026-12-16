import java.util.*;

class Solution {
    public int solve(TreeNode tree) {
        if (tree == null) return 0;
        return 1 + Math.max(solve(tree.left), solve(tree.right));
    }
}
