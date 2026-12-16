import java.util.*;

class Solution {
    private int goal, u;
    private Integer answer;
    private boolean done;

    private void visit(TreeNode node, int depth) {
        if (node == null || done) return;
        if (depth == goal) { answer = node.val; done = true; return; }
        if (node.val == u) goal = depth;
        visit(node.left, depth + 1);
        visit(node.right, depth + 1);
    }

    public Integer solve(TreeNode root, int u) {
        this.u = u; goal = -1; answer = null; done = false;
        visit(root, 0);
        return answer;
    }
}
