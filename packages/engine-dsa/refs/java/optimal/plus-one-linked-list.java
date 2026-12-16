import java.util.*;

class Node3 {
    int val;
    Node3 next;
    Node3(int val, Node3 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values) {
        Node3 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node3(values[i], head);
        Node3 dummy = new Node3(0, head), notNine = dummy;
        for (Node3 cur = head; cur != null; cur = cur.next) if (cur.val != 9) notNine = cur;
        notNine.val += 1;
        for (Node3 cur = notNine.next; cur != null; cur = cur.next) cur.val = 0;
        Node3 start = dummy.val == 1 ? dummy : head;
        List<Integer> out = new ArrayList<>();
        for (Node3 p = start; p != null; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
