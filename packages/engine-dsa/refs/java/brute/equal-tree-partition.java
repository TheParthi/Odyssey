import java.util.*;

class Solution {
    private TreeNode root;
    private long whole;
    private long total(TreeNode node) {
        if (node == null) return 0;
        return node.val + total(node.left) + total(node.right);
    }
    private boolean tryCut(TreeNode node) {
        if (node == null) return false;
        long part = total(node);
        if (node != root && 2 * part == whole) return true;
        return tryCut(node.left) || tryCut(node.right);
    }
    public boolean solve(TreeNode root) {
        this.root = root;
        whole = total(root);
        return tryCut(root);
    }
}
