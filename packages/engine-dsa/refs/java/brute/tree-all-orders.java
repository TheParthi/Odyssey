import java.util.*;

class Solution {
    private void pre(TreeNode n, List<Integer> o) { if (n == null) return; o.add(n.val); pre(n.left, o); pre(n.right, o); }
    private void in(TreeNode n, List<Integer> o) { if (n == null) return; in(n.left, o); o.add(n.val); in(n.right, o); }
    private void post(TreeNode n, List<Integer> o) { if (n == null) return; post(n.left, o); post(n.right, o); o.add(n.val); }

    private int[] arr(List<Integer> l) {
        int[] r = new int[l.size()];
        for (int i = 0; i < r.length; i++) r[i] = l.get(i);
        return r;
    }

    public int[][] solve(TreeNode tree) {
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>(), c = new ArrayList<>();
        pre(tree, a);
        in(tree, b);
        post(tree, c);
        return new int[][] { arr(b), arr(a), arr(c) };
    }
}
