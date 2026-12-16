import java.util.*;

class Node1 {
    int val;
    Node1 next;
    Node1(int val, Node1 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values, int pos) {
        Node1 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node1(values[i], head);
        Node1 node = head;
        for (int k = 0; k < pos; k++) node = node.next;
        Node1 after = node.next;
        node.val = after.val;
        node.next = after.next;
        List<Integer> out = new ArrayList<>();
        for (Node1 p = head; p != null; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
