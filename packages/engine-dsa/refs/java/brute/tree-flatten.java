import java.util.*;

class Solution {
    private void pre(TreeNode node, List<TreeNode> order) {
        if (node == null) return;
        order.add(node);
        pre(node.left, order);
        pre(node.right, order);
    }

    public TreeNode solve(TreeNode tree) {
        List<TreeNode> order = new ArrayList<>();
        pre(tree, order);
        for (int i = 0; i < order.size(); i++) {
            order.get(i).left = null;
            order.get(i).right = i + 1 < order.size() ? order.get(i + 1) : null;
        }
        return tree;
    }
}
