import java.util.*;

class Solution {
    private int[] arr;
    public boolean solve(TreeNode root, int[] arr) {
        this.arr = arr;
        return walk(root, 0);
    }
    private boolean walk(TreeNode node, int i) {
        if (node == null || node.val != arr[i]) return false;
        if (i == arr.length - 1) return node.left == null && node.right == null;
        return walk(node.left, i + 1) || walk(node.right, i + 1);
    }
}
