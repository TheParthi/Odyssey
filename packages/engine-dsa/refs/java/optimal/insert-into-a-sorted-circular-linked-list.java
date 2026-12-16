import java.util.*;

class Node2 {
    int val;
    Node2 next;
    Node2(int val, Node2 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values, int insertVal) {
        Node2 head = null, tail = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new Node2(values[i], head);
            if (tail == null) tail = head;
        }
        if (tail != null) tail.next = head;
        Node2 node = new Node2(insertVal, null);
        if (head == null) { node.next = node; head = node; }
        else {
            Node2 prev = head, cur = head.next;
            while (cur != head) {
                if (prev.val <= insertVal && insertVal <= cur.val) break;
                if (prev.val > cur.val && (insertVal >= prev.val || insertVal <= cur.val)) break;
                prev = cur;
                cur = cur.next;
            }
            node.next = cur;
            prev.next = node;
        }
        List<Integer> out = new ArrayList<>();
        out.add(head.val);
        for (Node2 p = head.next; p != head; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
