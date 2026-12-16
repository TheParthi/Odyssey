import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        TreeNode cur = tree;
        while (cur != null) {
            if (cur.left == null) {
                out.add(cur.val);
                cur = cur.right;
            } else {
                TreeNode pred = cur.left;
                while (pred.right != null && pred.right != cur) pred = pred.right;
                if (pred.right == null) {
                    pred.right = cur;
                    out.add(cur.val);
                    cur = cur.left;
                } else {
                    pred.right = null;
                    cur = cur.right;
                }
            }
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
