import java.util.*;

class Solution {
    private Set<Integer> targets;

    private Integer dfs(TreeNode node) {
        if (node == null) return null;
        if (targets.contains(node.val)) return node.val;
        Integer left = dfs(node.left);
        Integer right = dfs(node.right);
        if (left != null && right != null) return node.val;
        return left != null ? left : right;
    }

    public int solve(TreeNode root, int[] nodes) {
        targets = new HashSet<>();
        for (int x : nodes) targets.add(x);
        return dfs(root);
    }
}
