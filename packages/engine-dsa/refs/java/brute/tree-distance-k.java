import java.util.*;

class Solution {
    private List<TreeNode> toTarget = new ArrayList<>();
    private List<TreeNode> path = new ArrayList<>();
    private List<Integer> out = new ArrayList<>();
    private int target, K;

    private boolean find(TreeNode node) {
        if (node == null) return false;
        toTarget.add(node);
        if (node.val == target || find(node.left) || find(node.right)) return true;
        toTarget.remove(toTarget.size() - 1);
        return false;
    }

    private void walk(TreeNode node) {
        if (node == null) return;
        path.add(node);
        int c = 0;
        while (c < path.size() && c < toTarget.size() && path.get(c) == toTarget.get(c)) c++;
        if (path.size() - c + toTarget.size() - c == K) out.add(node.val);
        walk(node.left);
        walk(node.right);
        path.remove(path.size() - 1);
    }

    public int[] solve(TreeNode tree, int target, int k) {
        this.target = target;
        this.K = k;
        find(tree);
        walk(tree);
        Collections.sort(out);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
