import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        TreeNode cur = root, prev = null, prevRight = null;
        while (cur != null) {
            TreeNode next = cur.left, keep = cur.right;
            cur.left = prevRight;
            cur.right = prev;
            prevRight = keep;
            prev = cur;
            cur = next;
        }
        return prev;
    }
}
