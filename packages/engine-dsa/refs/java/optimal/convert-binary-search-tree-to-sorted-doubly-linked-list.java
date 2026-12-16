import java.util.*;

class Solution {
    private TreeNode head = null, prev = null;
    private void link(TreeNode node) {
        if (node == null) return;
        link(node.left);
        if (prev == null) head = node; else { prev.right = node; node.left = prev; }
        prev = node;
        link(node.right);
    }
    public Result solve(TreeNode root) {
        link(root);
        List<Integer> f = new ArrayList<>(), b = new ArrayList<>();
        if (head != null) {
            head.left = prev; prev.right = head;
            TreeNode cur = head;
            do { f.add(cur.val); cur = cur.right; } while (cur != head);
            cur = head.left;
            for (int k = 0; k < f.size(); k++) { b.add(cur.val); cur = cur.left; }
        }
        return new Result(f.stream().mapToInt(Integer::intValue).toArray(), b.stream().mapToInt(Integer::intValue).toArray());
    }
}
