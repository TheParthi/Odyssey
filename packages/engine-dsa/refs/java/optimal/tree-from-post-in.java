import java.util.*;

class Solution {
    private final Map<Integer, Integer> where = new HashMap<>();
    private int[] postorder;
    private int next;

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        int val = postorder[next--];
        TreeNode node = new TreeNode(val);
        int mid = where.get(val);
        node.right = build(mid + 1, hi);
        node.left = build(lo, mid - 1);
        return node;
    }

    public TreeNode solve(int[] inorder, int[] postorder) {
        this.postorder = postorder;
        this.next = postorder.length - 1;
        for (int i = 0; i < inorder.length; i++) where.put(inorder[i], i);
        return build(0, inorder.length - 1);
    }
}
