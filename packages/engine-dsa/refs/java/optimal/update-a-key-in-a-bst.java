import java.util.*;

class Solution {
    static class N { int key; N left, right; N(int k) { key = k; } }

    public String solve(int[] keys, int[][] updates) {
        N root = null;
        for (int k : keys) root = insert(root, k);
        List<String> out = new ArrayList<>();
        for (int[] u : updates) {
            int a = u[0], b = u[1];
            if (!find(root, a)) out.add("NOT FOUND");
            else if (a != b && find(root, b)) out.add("EXISTS");
            else if (a != b) root = insert(remove(root, a), b);
        }
        StringBuilder ino = new StringBuilder("INORDER: "), pre = new StringBuilder("PREORDER: ");
        boolean firstI = true, firstP = true;
        ArrayDeque<N> stack = new ArrayDeque<>();
        N node = root;
        while (node != null || !stack.isEmpty()) {
            while (node != null) {
                if (!firstP) pre.append(' ');
                pre.append(node.key); firstP = false;
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            if (!firstI) ino.append(' ');
            ino.append(node.key); firstI = false;
            node = node.right;
        }
        out.add(ino.toString());
        out.add(pre.toString());
        return String.join(" | ", out);
    }

    static boolean find(N node, int k) {
        N cur = node;
        while (cur != null && cur.key != k) cur = k < cur.key ? cur.left : cur.right;
        return cur != null;
    }

    static N insert(N node, int k) {
        N fresh = new N(k);
        if (node == null) return fresh;
        N parent = null, cur = node;
        while (cur != null) { parent = cur; cur = k < cur.key ? cur.left : cur.right; }
        if (k < parent.key) parent.left = fresh; else parent.right = fresh;
        return node;
    }

    static N remove(N node, int k) {
        N parent = null, cur = node;
        while (cur.key != k) { parent = cur; cur = k < cur.key ? cur.left : cur.right; }
        if (cur.left != null && cur.right != null) {
            N sp = cur, s = cur.right;
            while (s.left != null) { sp = s; s = s.left; }
            cur.key = s.key;
            parent = sp;
            cur = s;
        }
        N child = cur.left != null ? cur.left : cur.right;
        if (parent == null) return child;
        if (parent.left == cur) parent.left = child; else parent.right = child;
        return node;
    }
}
