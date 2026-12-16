import java.util.*;

class Solution {
    private void inorder(TreeNode n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out); out.add(n.val); inorder(n.right, out);
    }
    public int[] solve(TreeNode root, double target, int k) {
        List<Integer> vals = new ArrayList<>();
        inorder(root, vals);
        int lo = 0, hi = vals.size() - 1;
        while (hi - lo + 1 > k) {
            if (Math.abs(vals.get(lo) - target) > Math.abs(vals.get(hi) - target)) lo++; else hi--;
        }
        int[] out = new int[hi - lo + 1];
        for (int i = lo; i <= hi; i++) out[i - lo] = vals.get(i);
        return out;
    }
}
