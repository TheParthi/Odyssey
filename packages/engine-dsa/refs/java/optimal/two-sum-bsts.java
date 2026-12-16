import java.util.*;

class Solution {
    private void inorder(TreeNode n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out); out.add(n.val); inorder(n.right, out);
    }
    public boolean solve(TreeNode root1, TreeNode root2, int target) {
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>();
        inorder(root1, a); inorder(root2, b);
        int i = 0, j = b.size() - 1;
        while (i < a.size() && j >= 0) {
            long s = (long) a.get(i) + b.get(j);
            if (s == target) return true;
            if (s < target) i++; else j--;
        }
        return false;
    }
}
