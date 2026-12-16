import java.util.*;

class Solution {
    private final Map<Integer, Integer> where = new HashMap<>();
    private int[] preorder;
    private int next = 0;

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        int val = preorder[next++];
        TreeNode node = new TreeNode(val);
        int mid = where.get(val);
        node.left = build(lo, mid - 1);
        node.right = build(mid + 1, hi);
        return node;
    }

    public TreeNode solve(int[] preorder, int[] inorder) {
        this.preorder = preorder;
        for (int i = 0; i < inorder.length; i++) where.put(inorder[i], i);
        return build(0, inorder.length - 1);
    }
}
