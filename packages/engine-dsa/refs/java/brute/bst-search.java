import java.util.*;

class Solution {
    private TreeNode find(TreeNode node, int val) {
        if (node == null) return null;
        if (node.val == val) return node;
        TreeNode left = find(node.left, val);
        if (left != null) return left;
        return find(node.right, val);
    }

    public TreeNode solve(TreeNode tree, int val) {
        return find(tree, val);
    }
}
