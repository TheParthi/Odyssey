import java.util.*;

class Solution {
    private int answer, p, q;

    private int reach(TreeNode node) {
        if (node == null) return -1;
        int left = reach(node.left);
        int right = reach(node.right);
        boolean here = node.val == p || node.val == q;
        int below = Math.max(left, right);
        if (left >= 0 && right >= 0) answer = left + right + 2;
        else if (here && below >= 0) answer = below + 1;
        else if (here) return 0;
        else if (below >= 0) return below + 1;
        return -1;
    }

    public int solve(TreeNode root, int p, int q) {
        if (p == q) return 0;
        this.p = p; this.q = q; answer = -1;
        reach(root);
        return answer;
    }
}
