import java.util.*;

class Solution {
    private String text(TreeNode node) {
        if (node == null) return "";
        if (node.len == 0) return node.val;
        return text(node.left) + text(node.right);
    }

    public String solve(TreeNode root, int k) {
        String whole = text(root);
        return String.valueOf(whole.charAt(k - 1));
    }
}
