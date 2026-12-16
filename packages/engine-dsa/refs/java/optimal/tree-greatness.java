import java.util.*;

class Solution {
    private long best;

    private void walk(TreeNode node, long pathSum, long great) {
        if (great > best) best = great;
        if (node.left != null) walk(node.left, pathSum + node.left.val, great + pathSum + node.left.val);
        if (node.right != null) walk(node.right, pathSum + node.right.val, great + pathSum + node.right.val);
    }

    public int solve(TreeNode root) {
        best = root.val;
        walk(root, root.val, root.val);
        return (int) best;
    }
}
