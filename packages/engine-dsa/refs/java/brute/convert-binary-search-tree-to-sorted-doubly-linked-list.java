import java.util.*;

class Solution {
    private final List<TreeNode> order = new ArrayList<>();
    private void inorder(TreeNode node) {
        if (node == null) return;
        inorder(node.left);
        order.add(node);
        inorder(node.right);
    }
    public Result solve(TreeNode root) {
        inorder(root);
        List<Integer> f = new ArrayList<>(), b = new ArrayList<>();
        int n = order.size();
        if (n > 0) {
            for (int k = 0; k < n; k++) {
                order.get(k).right = order.get((k + 1) % n);
                order.get(k).left = order.get((k + n - 1) % n);
            }
            TreeNode head = order.get(0);
            TreeNode cur = head;
            f.add(cur.val);
            cur = cur.right;
            while (cur != head) { f.add(cur.val); cur = cur.right; }
            cur = head.left;
            for (int k = 0; k < f.size(); k++) { b.add(cur.val); cur = cur.left; }
        }
        return new Result(f.stream().mapToInt(Integer::intValue).toArray(), b.stream().mapToInt(Integer::intValue).toArray());
    }
}
