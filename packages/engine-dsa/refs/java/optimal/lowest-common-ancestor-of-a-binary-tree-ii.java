import java.util.*;

class Solution {
    private Integer answer;
    private int p, q;

    private int count(TreeNode node) {
        if (node == null) return 0;
        int left = count(node.left);
        int right = count(node.right);
        int here = node.val == p || node.val == q ? 1 : 0;
        int total = left + right + here;
        if (total == 2 && answer == null) answer = node.val;
        return total;
    }

    public Integer solve(TreeNode root, int p, int q) {
        this.p = p; this.q = q; answer = null;
        count(root);
        return answer;
    }
}
