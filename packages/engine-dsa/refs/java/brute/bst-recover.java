import java.util.*;

class Solution {
    private void walk(TreeNode node, List<TreeNode> order) {
        if (node == null) return;
        walk(node.left, order);
        order.add(node);
        walk(node.right, order);
    }

    public TreeNode solve(TreeNode tree) {
        List<TreeNode> order = new ArrayList<>();
        walk(tree, order);
        int[] sorted = new int[order.size()];
        for (int j = 0; j < sorted.length; j++) sorted[j] = order.get(j).val;
        Arrays.sort(sorted);
        for (int j = 0; j < sorted.length; j++) order.get(j).val = sorted[j];
        return tree;
    }
}
