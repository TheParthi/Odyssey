import java.util.*;

class Solution {
    private int[] count = new int[26];

    private void walk(TreeNode node, int sign) {
        if (node.val.equals("+")) { walk(node.left, sign); walk(node.right, sign); }
        else count[node.val.charAt(0) - 'a'] += sign;
    }

    public boolean solve(TreeNode root1, TreeNode root2) {
        count = new int[26];
        walk(root1, 1);
        walk(root2, -1);
        for (int k = 0; k < 26; k++) if (count[k] != 0) return false;
        return true;
    }
}
