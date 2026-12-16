import java.util.*;

class Solution {
    private final Set<TreeNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
    private TreeNode fix(TreeNode node) {
        if (node == null) return null;
        if (node.right != null && seen.contains(node.right)) return null;
        seen.add(node);
        node.right = fix(node.right);
        node.left = fix(node.left);
        return node;
    }
    public TreeNode solve(TreeNode root) {
        return fix(root);
    }
}
