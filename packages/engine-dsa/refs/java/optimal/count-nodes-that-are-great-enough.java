import java.util.*;

class Solution {
    private int count = 0, k;
    private List<Integer> smallest(TreeNode node) {
        if (node == null) return new ArrayList<>();
        List<Integer> keep = smallest(node.left);
        keep.addAll(smallest(node.right));
        keep.add(node.val);
        Collections.sort(keep);
        if (keep.size() > k) keep = new ArrayList<>(keep.subList(0, k));
        if (keep.size() == k && keep.get(k - 1) < node.val) count++;
        return keep;
    }
    public int solve(TreeNode root, int k) {
        this.k = k;
        smallest(root);
        return count;
    }
}
