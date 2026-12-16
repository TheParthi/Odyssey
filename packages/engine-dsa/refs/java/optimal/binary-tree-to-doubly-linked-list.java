import java.util.*;

class Solution {
    private TreeNode head, prev;

    private void convert(TreeNode node) {
        if (node == null) return;
        convert(node.left);
        if (prev == null) head = node;
        else { prev.right = node; node.left = prev; }
        prev = node;
        convert(node.right);
    }

    public Result solve(TreeNode root) {
        head = null; prev = null;
        convert(root);
        List<Integer> f = new ArrayList<>(), b = new ArrayList<>();
        TreeNode cur = head, tail = null;
        while (cur != null) { f.add(cur.val); tail = cur; cur = cur.right; }
        while (tail != null) { b.add(tail.val); tail = tail.left; }
        int[] fa = new int[f.size()], ba = new int[b.size()];
        for (int i = 0; i < fa.length; i++) fa[i] = f.get(i);
        for (int i = 0; i < ba.length; i++) ba[i] = b.get(i);
        return new Result(fa, ba);
    }
}
