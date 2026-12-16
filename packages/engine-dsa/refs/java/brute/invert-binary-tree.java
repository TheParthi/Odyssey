import java.util.*;

class Solution {
    TreeNode mirror(TreeNode node) {
        if (node == null) return null;
        TreeNode left = mirror(node.right);
        TreeNode right = mirror(node.left);
        TreeNode copy = new TreeNode(node.val);
        copy.id = node.id;
        copy.left = left;
        copy.right = right;
        return copy;
    }
    public TreeNode solve(TreeNode root) {
        return mirror(root);
    }
}
