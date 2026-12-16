import java.util.*;

class Solution {
    private int answer;

    private void dfs(TreeNode node, int parentVal, int length) {
        if (node == null) return;
        int run = node.val == parentVal + 1 ? length + 1 : 1;
        answer = Math.max(answer, run);
        dfs(node.left, node.val, run);
        dfs(node.right, node.val, run);
    }

    public int solve(TreeNode root) {
        answer = 0;
        dfs(root, root.val, 0);
        return answer;
    }
}
