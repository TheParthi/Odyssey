import java.util.*;

class Solution {
    private void inorder(TreeNode node, List<TreeNode> order) {
        if (node == null) return;
        inorder(node.left, order);
        order.add(node);
        inorder(node.right, order);
    }

    public Result solve(TreeNode root) {
        List<TreeNode> order = new ArrayList<>();
        inorder(root, order);
        if (order.isEmpty()) return new Result(new int[0], new int[0]);
        for (int k = 0; k < order.size(); k++) {
            order.get(k).left = k > 0 ? order.get(k - 1) : null;
            order.get(k).right = k + 1 < order.size() ? order.get(k + 1) : null;
        }
        List<Integer> f = new ArrayList<>(), b = new ArrayList<>();
        TreeNode cur = order.get(0), tail = null;
        while (cur != null) { f.add(cur.val); tail = cur; cur = cur.right; }
        while (tail != null) { b.add(tail.val); tail = tail.left; }
        int[] fa = new int[f.size()], ba = new int[b.size()];
        for (int i = 0; i < fa.length; i++) fa[i] = f.get(i);
        for (int i = 0; i < ba.length; i++) ba[i] = b.get(i);
        return new Result(fa, ba);
    }
}
