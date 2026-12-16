import java.util.*;

class Solution {
    private final List<Integer> out = new ArrayList<>();

    private boolean isLeaf(TreeNode n) {
        return n.left == null && n.right == null;
    }

    private void leaves(TreeNode node) {
        if (node == null) return;
        if (isLeaf(node)) out.add(node.val);
        leaves(node.left);
        leaves(node.right);
    }

    public int[] solve(TreeNode tree) {
        if (tree == null) return new int[0];
        if (!isLeaf(tree)) out.add(tree.val);
        TreeNode cur = tree.left;
        while (cur != null) {
            if (!isLeaf(cur)) out.add(cur.val);
            cur = cur.left != null ? cur.left : cur.right;
        }
        leaves(tree);
        List<Integer> right = new ArrayList<>();
        cur = tree.right;
        while (cur != null) {
            if (!isLeaf(cur)) right.add(cur.val);
            cur = cur.right != null ? cur.right : cur.left;
        }
        for (int i = right.size() - 1; i >= 0; i--) out.add(right.get(i));
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
