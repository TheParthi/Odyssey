import java.util.*;

class Solution {
    public String solve(TreeNode root, int k) {
        TreeNode node = root;
        int pos = k;
        while (node.len != 0) {
            int leftSize = 0;
            if (node.left != null) leftSize = node.left.len == 0 ? node.left.val.length() : node.left.len;
            if (pos <= leftSize) node = node.left;
            else { pos -= leftSize; node = node.right; }
        }
        return String.valueOf(node.val.charAt(pos - 1));
    }
}
