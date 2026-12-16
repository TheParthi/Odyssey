import java.util.*;

class Solution {
    public TreeNode solve(TreeNode tree) {
        TreeNode cur = tree;
        while (cur != null) {
            if (cur.left != null) {
                TreeNode last = cur.left;
                while (last.right != null) last = last.right;
                last.right = cur.right;
                cur.right = cur.left;
                cur.left = null;
            }
            cur = cur.right;
        }
        return tree;
    }
}
