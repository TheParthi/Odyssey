import java.util.*;

class Solution {
    private TreeNode mirror(TreeNode node) {
        if (node == null) return null;
        return new TreeNode(node.val, mirror(node.right), mirror(node.left));
    }

    private boolean same(TreeNode a, TreeNode b) {
        if (a == null || b == null) return a == b;
        if (a.val != b.val) return false;
        return same(a.left, b.left) && same(a.right, b.right);
    }

    public boolean solve(TreeNode tree) {
        return same(tree, mirror(tree));
    }
}
