import java.util.*;

class Solution {
    private TreeNode root;
    private int depthOf(TreeNode target) {
        List<TreeNode> level = new ArrayList<>();
        level.add(root);
        int depth = 0;
        while (true) {
            boolean found = false;
            for (TreeNode n : level) if (n == target) { found = true; break; }
            if (found) return depth;
            List<TreeNode> next = new ArrayList<>();
            for (TreeNode n : level) {
                if (n.left != null) next.add(n.left);
                if (n.right != null) next.add(n.right);
            }
            level = next;
            depth++;
        }
    }
    private TreeNode cut(TreeNode node) {
        if (node == null) return null;
        int gap = node.right == null ? -1 : depthOf(node.right) - depthOf(node);
        if (gap == 0) return null;
        node.left = cut(node.left);
        node.right = cut(node.right);
        return node;
    }
    public TreeNode solve(TreeNode root) {
        this.root = root;
        return cut(root);
    }
}
