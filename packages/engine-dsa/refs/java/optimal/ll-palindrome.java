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

    static SNode reverse(SNode cur) {
        SNode prev = null;
        while (cur != null) {
            SNode nxt = cur.next;
            cur.next = prev;
            prev = cur;
            cur = nxt;
        }
        return prev;
    }

    public boolean solve(int[] values) {
        SNode head = build(values);
        SNode slow = head, fast = head;
        while (fast.next != null && fast.next.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }
        SNode second = reverse(slow.next);
        boolean ok = true;
        for (SNode a = head, b = second; b != null; a = a.next, b = b.next) {
            if (a.val != b.val) { ok = false; break; }
        }
        slow.next = reverse(second);
        return ok;
    }
}
