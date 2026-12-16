import java.util.*;

class Solution {
    public Integer solve(TreeNode node) {
        TreeNode cur = node;
        if (cur.right != null) {
            cur = cur.right;
            while (cur.left != null) cur = cur.left;
            return cur.val;
        }
        while (cur.parent != null && cur.parent.right == cur) cur = cur.parent;
        return cur.parent == null ? null : cur.parent.val;
    }
}
