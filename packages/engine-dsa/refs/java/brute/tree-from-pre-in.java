import java.util.*;

class Solution {
    private int next;
    private int[] pre, in;

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        int val = pre[next++];
        TreeNode node = new TreeNode(val);
        int mid = lo;
        while (in[mid] != val) mid++;
        node.left = build(lo, mid - 1);
        node.right = build(mid + 1, hi);
        return node;
    }

    public TreeNode solve(int[] preorder, int[] inorder) {
        pre = preorder;
        in = inorder;
        next = 0;
        return build(0, inorder.length - 1);
    }
}
