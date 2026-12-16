import java.util.*;

class Solution {
    private int i;
    private int[] pre;
    private Map<Integer, Integer> at = new HashMap<>();

    private TreeNode build(int lo, int hi) {
        if (lo > hi) return null;
        TreeNode node = new TreeNode(pre[i++]);
        int mid = at.get(node.val);
        node.left = build(lo, mid - 1);
        node.right = build(mid + 1, hi);
        return node;
    }

    public TreeNode solve(int[] preorder) {
        int[] inorder = preorder.clone();
        Arrays.sort(inorder);
        at.clear();
        for (int j = 0; j < inorder.length; j++) at.put(inorder[j], j);
        pre = preorder;
        i = 0;
        return build(0, inorder.length - 1);
    }
}
