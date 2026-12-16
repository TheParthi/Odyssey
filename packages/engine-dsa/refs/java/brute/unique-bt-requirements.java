import java.util.*;

class UNode {
    int val;
    UNode left, right;
    UNode(int v) { val = v; }
}

class Solution {
    private void walk(UNode node, int kind, List<Integer> out) {
        if (node == null) return;
        if (kind == 1) out.add(node.val);
        walk(node.left, kind, out);
        if (kind == 2) out.add(node.val);
        walk(node.right, kind, out);
        if (kind == 3) out.add(node.val);
    }

    public boolean solve(int a, int b) {
        Set<String> seen = new HashSet<>();
        for (int top = 1; top <= 2; top++) {
            for (int side = 0; side < 2; side++) {
                UNode root = new UNode(top);
                UNode child = new UNode(3 - top);
                if (side == 0) root.left = child;
                else root.right = child;
                List<Integer> x = new ArrayList<>(), y = new ArrayList<>();
                walk(root, a, x);
                walk(root, b, y);
                if (!seen.add(x + " / " + y)) return false;
            }
        }
        return true;
    }
}
