import java.util.*;

class Solution {
    List<TreeNode> leaves = new ArrayList<>();
    void collect(TreeNode node) {
        if (node == null) return;
        if (node.left == null && node.right == null) leaves.add(node);
        collect(node.left);
        collect(node.right);
    }
    String find(TreeNode node, TreeNode leaf) {
        if (node == null) return null;
        if (node == leaf) return String.valueOf(node.val);
        String below = find(node.left, leaf);
        if (below == null) below = find(node.right, leaf);
        if (below == null) return null;
        return node.val + "->" + below;
    }
    public String[] solve(TreeNode root) {
        collect(root);
        String[] paths = new String[leaves.size()];
        for (int i = 0; i < leaves.size(); i++) paths[i] = find(root, leaves.get(i));
        return paths;
    }
}
