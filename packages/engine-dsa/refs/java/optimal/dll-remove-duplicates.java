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
        // Walk to the tail along next, then read the values back along prev,
        // so a broken prev link shows up as a wrong answer.
        DNode tail = head;
        while (tail != null && tail.next != null) tail = tail.next;
        List<Integer> out = new ArrayList<>();
        for (DNode p = tail; p != null; p = p.prev) out.add(p.val);
        Collections.reverse(out);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    public int[] solve(int[] values) {
        DNode head = build(values);
        DNode cur = head;
        while (cur != null && cur.next != null) {
            if (cur.next.val == cur.val) {
                DNode dup = cur.next;
                cur.next = dup.next;
                if (dup.next != null) dup.next.prev = cur;
                dup.prev = null;
                dup.next = null;
            } else {
                cur = cur.next;
            }
        }
        return toArray(head);
    }
}
