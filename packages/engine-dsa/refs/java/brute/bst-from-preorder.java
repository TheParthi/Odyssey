import java.util.*;

class Solution {
    public TreeNode solve(int[] preorder) {
        TreeNode root = null;
        for (int v : preorder) {
            if (root == null) { root = new TreeNode(v); continue; }
            TreeNode cur = root;
            while (v < cur.val ? cur.left != null : cur.right != null) cur = v < cur.val ? cur.left : cur.right;
            if (v < cur.val) cur.left = new TreeNode(v);
            else cur.right = new TreeNode(v);
        }
        return root;
    }
}
