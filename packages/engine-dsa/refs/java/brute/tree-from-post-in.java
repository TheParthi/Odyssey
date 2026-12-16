import java.util.*;

class Solution {
    private int next;
    private int[] post, in;

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        int val = post[next--];
        TreeNode node = new TreeNode(val);
        int mid = lo;
        while (in[mid] != val) mid++;
        node.right = build(mid + 1, hi);
        node.left = build(lo, mid - 1);
        return node;
    }

    public TreeNode solve(int[] inorder, int[] postorder) {
        post = postorder;
        in = inorder;
        next = postorder.length - 1;
        return build(0, inorder.length - 1);
    }
}
