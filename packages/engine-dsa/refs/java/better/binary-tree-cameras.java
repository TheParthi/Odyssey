import java.util.*;

class Solution {
    int NONE;
    int[] dp(TreeNode node) {
        if (node == null) return new int[]{NONE, 0, 0};
        int[] l = dp(node.left), r = dp(node.right);
        int cam = 1 + Math.min(l[0], Math.min(l[1], l[2])) + Math.min(r[0], Math.min(r[1], r[2]));
        int seen = Math.min(l[0] + Math.min(r[0], r[1]), r[0] + Math.min(l[0], l[1]));
        int open = l[1] + r[1];
        return new int[]{cam, seen, open};
    }
    int count(TreeNode t) { return t == null ? 0 : 1 + count(t.left) + count(t.right); }
    public int solve(TreeNode root) {
        NONE = count(root) + 1;
        int[] top = dp(root);
        return Math.min(top[0], top[1]);
    }
}
