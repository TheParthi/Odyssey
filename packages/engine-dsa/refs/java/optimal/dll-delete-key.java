import java.util.*;

class DNode {
    int val;
    DNode prev, next;
    DNode(int val) { this.val = val; }
}

class Solution {
    static DNode build(int[] values) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i]);
            node.next = head;
            if (head != null) head.prev = node;
            head = node;
        }
        return head;
    }

    static int[] toArray(DNode head) {
        List<Integer> out = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    public int[] solve(int[] values, int key) {
        DNode head = build(values);
        DNode cur = head;
        while (cur != null) {
            DNode after = cur.next;
            if (cur.val == key) {
                if (cur.prev != null) cur.prev.next = after;
                else head = after;
                if (after != null) after.prev = cur.prev;
                cur.prev = null;
                cur.next = null;
            }
            cur = after;
        }
        return toArray(head);
    }
}
