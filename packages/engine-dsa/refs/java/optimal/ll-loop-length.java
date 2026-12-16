import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val, SNode next) { this.val = val; this.next = next; }
}

class Solution {
    static SNode build(int[] v) {
        SNode head = null;
        for (int i = v.length - 1; i >= 0; i--) head = new SNode(v[i], head);
        return head;
    }

    static int[] toArray(SNode head) {
        List<Integer> out = new ArrayList<>();
        for (SNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    public int solve(int[] values, int pos) {
        SNode head = build(values);
        if (pos >= 0) {
            SNode at = head;
            for (int i = 0; i < pos; i++) at = at.next;
            SNode tail = head;
            while (tail.next != null) tail = tail.next;
            tail.next = at;
        }
        SNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) {
                int count = 1;
                for (SNode cur = slow.next; cur != slow; cur = cur.next) count++;
                return count;
            }
        }
        return 0;
    }
}
