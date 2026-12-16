import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        TreeNode leftmost = root;
        while (leftmost != null && leftmost.left != null) {
            TreeNode cur = leftmost;
            while (cur != null) {
                cur.left.next = cur.right;
                if (cur.next != null) cur.right.next = cur.next.left;
                cur = cur.next;
            }
            leftmost = leftmost.left;
        }
        return root;
    }
}
