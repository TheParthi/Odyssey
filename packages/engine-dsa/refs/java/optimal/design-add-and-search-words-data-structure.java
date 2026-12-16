import java.util.*;

class Solution {
    static class Node { Node[] next = new Node[26]; boolean end; }
    Node root = new Node();
    public Boolean[] solve(String[][] ops) {
        Boolean[] out = new Boolean[ops.length];
        for (int i = 0; i < ops.length; i++) {
            String w = ops[i][1];
            if (ops[i][0].equals("add")) {
                Node n = root;
                for (char c : w.toCharArray()) { if (n.next[c - 'a'] == null) n.next[c - 'a'] = new Node(); n = n.next[c - 'a']; }
                n.end = true;
                out[i] = null;
            } else out[i] = search(root, w, 0);
        }
        return out;
    }
    boolean search(Node n, String w, int i) {
        if (n == null) return false;
        if (i == w.length()) return n.end;
        char c = w.charAt(i);
        if (c != '.') return search(n.next[c - 'a'], w, i + 1);
        for (Node k : n.next) if (k != null && search(k, w, i + 1)) return true;
        return false;
    }
}
