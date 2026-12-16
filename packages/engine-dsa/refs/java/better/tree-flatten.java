import java.util.*;

class Solution {
    private TreeNode prev = null;

    private void flat(TreeNode node) {
        if (node == null) return;
        flat(node.right);
        flat(node.left);
        node.right = prev;
        node.left = null;
        prev = node;
    }

    public TreeNode solve(TreeNode tree) {
        prev = null;
        flat(tree);
        return tree;
    }
}
